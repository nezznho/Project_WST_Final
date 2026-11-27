<?php

namespace App\Services;

use App\Models\LoginActivity;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Login / logout business logic for the SPA (Sanctum cookie session).
 *
 * Rules:
 *  - Users can sign in with email OR username.
 *  - After N consecutive failed attempts (security.max_login_attempts)
 *    the account is locked for M minutes (security.lockout_minutes).
 *  - Inactive / suspended accounts cannot sign in.
 *  - Every attempt is written to login_activities, and successful
 *    logins/logouts also go to the audit trail.
 */
class AuthService
{
    public function __construct(
        private readonly SettingsService $settings,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @throws ValidationException when the login fails for any reason
     */
    public function login(Request $request, string $login, string $password, bool $remember = false): User
    {
        $user = $this->authenticate($request, $login, $password);

        Auth::guard('web')->login($user, $remember);
        $request->session()->regenerate(); // prevents session fixation

        return $user;
    }

    /**
     * Run every login check (lockout, password, status, maintenance) and record the
     * result, without starting a session. Shared by the SPA login above and the token
     * login (POST /api/v1/auth/login) used by API clients such as Postman.
     *
     * @throws ValidationException when the login fails for any reason
     */
    public function authenticate(Request $request, string $login, string $password): User
    {
        $user = User::query()
            ->where('email', $login)
            ->orWhere('username', $login)
            ->first();

        // 1. Unknown account: same generic message as a wrong password (don't reveal which accounts exist)
        if (! $user) {
            $this->recordAttempt($request, null, $login, LoginActivity::STATUS_FAILED, 'invalid_credentials');
            $this->fail('These credentials do not match our records.');
        }

        // 2. Account temporarily locked after too many failures
        if ($user->isLocked()) {
            $this->recordAttempt($request, $user, $login, LoginActivity::STATUS_FAILED, 'locked');
            $minutes = (int) ceil(now()->diffInSeconds($user->locked_until) / 60);
            $this->fail("This account is temporarily locked. Try again in {$minutes} minute(s).");
        }

        // 3. Wrong password: count the failure and lock if the limit is reached
        if (! Hash::check($password, $user->password)) {
            $this->registerFailedAttempt($user);
            $this->recordAttempt($request, $user, $login, LoginActivity::STATUS_FAILED, 'invalid_credentials');
            $this->audit->log('login_failed', 'auth', $user, description: 'Failed login attempt', userId: $user->id);
            $this->fail('These credentials do not match our records.');
        }

        // 4. Deactivated or suspended account
        if (! $user->isActive()) {
            $this->recordAttempt($request, $user, $login, LoginActivity::STATUS_FAILED, 'account_'.$user->status);
            $this->fail('This account is '.$user->status.'. Please contact the system administrator.');
        }

        // 5. Maintenance mode: only Super Admins may sign in
        if ($this->settings->get('maintenance.maintenance_mode', false) && ! $user->hasRole('super_admin')) {
            $this->recordAttempt($request, $user, $login, LoginActivity::STATUS_FAILED, 'maintenance_mode');
            $this->fail((string) $this->settings->get('maintenance.maintenance_message', 'HealthUP is under maintenance.'));
        }

        // 6. Success
        $user->forceFill([
            'failed_login_attempts' => 0,
            'locked_until' => null,
            'last_login_at' => now(),
        ])->save();

        $this->recordAttempt($request, $user, $login, LoginActivity::STATUS_SUCCESS);
        $this->audit->log('login', 'auth', $user, description: 'Signed in', userId: $user->id);

        return $user;
    }

    public function logout(Request $request): void
    {
        $this->recordLogout($request, $request->user());

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    /** Write a logout to login_activities and the audit trail. */
    public function recordLogout(Request $request, ?User $user): void
    {
        if ($user) {
            $this->recordAttempt($request, $user, $user->email, LoginActivity::STATUS_LOGOUT);
            $this->audit->log('logout', 'auth', $user, description: 'Signed out', userId: $user->id);
        }
    }

    private function registerFailedAttempt(User $user): void
    {
        $maxAttempts = (int) $this->settings->get('security.max_login_attempts', 5);
        $lockoutMinutes = (int) $this->settings->get('security.lockout_minutes', 15);

        $attempts = $user->failed_login_attempts + 1;

        $user->forceFill([
            'failed_login_attempts' => $attempts,
            'locked_until' => $attempts >= $maxAttempts ? now()->addMinutes($lockoutMinutes) : null,
        ])->save();

        if ($attempts >= $maxAttempts) {
            $this->audit->log('locked', 'auth', $user, description: "Account locked after {$attempts} failed attempts", userId: $user->id);
        }
    }

    private function recordAttempt(Request $request, ?User $user, string $login, string $status, ?string $reason = null): void
    {
        LoginActivity::create([
            'user_id' => $user?->id,
            'email_attempted' => $login,
            'ip_address' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 1000) ?: null,
            'status' => $status,
            'failure_reason' => $reason,
        ]);
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['login' => $message]);
    }
}
