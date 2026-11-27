<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\AuthUserResource;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Bearer-token authentication for API clients (Postman, mobile apps).
 * The React SPA keeps using the cookie session (/sanctum/csrf-cookie + /login).
 *
 *   POST /api/v1/auth/register  public: creates a citizen account and returns a token
 *   POST /api/v1/auth/login     public: email or username + password, returns a token
 *   GET  /api/v1/auth/me        the user that owns the token
 *   POST /api/v1/auth/refresh   revokes the current token and returns a new one
 *   POST /api/v1/auth/logout    revokes the current token
 *
 * Send the token as "Authorization: Bearer <access_token>".
 */
class TokenAuthController extends Controller
{
    private const TOKEN_NAME = 'api';

    public function __construct(private readonly AuthService $auth) {}

    /** Citizen self-registration. Never grants staff or admin access. */
    public function register(RegisterRequest $request, AuditLogger $audit): JsonResponse
    {
        $user = DB::transaction(function () use ($request) {
            $user = User::create([
                ...$request->safe()->except(['password']),
                'username' => $request->filled('username')
                    ? $request->string('username')->toString()
                    : $this->usernameFromEmail($request->string('email')->toString()),
                'password' => $request->string('password')->toString(),
                'user_type' => User::TYPE_CITIZEN,
                'status' => User::STATUS_ACTIVE,
                'must_change_password' => false,
            ]);
            $user->assignRole('citizen');

            return $user;
        });

        $audit->log('registered', 'auth', $user, description: 'Registered a citizen account', userId: $user->id);

        return $this->tokenResponse('Registered successfully', $user, 201);
    }

    /** Same checks as the SPA login: lockout, inactive accounts, maintenance mode. */
    public function login(LoginRequest $request): JsonResponse
    {
        $user = $this->auth->authenticate(
            $request,
            $request->string('login')->trim()->toString(),
            $request->string('password')->toString(),
        );

        return $this->tokenResponse('Login successful', $user);
    }

    public function me(Request $request): AuthUserResource
    {
        return new AuthUserResource($request->user()->load('department'));
    }

    public function refresh(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->revokeCurrentToken($request);

        return $this->tokenResponse('Token refreshed', $user);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->auth->recordLogout($request, $request->user());
        $this->revokeCurrentToken($request);

        return response()->json(['message' => 'Successfully logged out']);
    }

    private function tokenResponse(string $message, User $user, int $status = 200): JsonResponse
    {
        $token = $user->createToken(self::TOKEN_NAME);
        $minutes = config('sanctum.expiration');

        return response()->json([
            'message' => $message,
            'data' => [
                'access_token' => $token->plainTextToken,
                'token_type' => 'Bearer',
                'expires_in' => $minutes ? (int) $minutes * 60 : null,
                'user' => new AuthUserResource($user->load('department')),
            ],
        ], $status);
    }

    /** "zen.cruz@gmail.com" -> "zen.cruz", then "zen.cruz1", "zen.cruz2"... until it is free. */
    private function usernameFromEmail(string $email): string
    {
        $base = preg_replace('/[^A-Za-z0-9._-]/', '', strtolower(strstr($email, '@', true) ?: $email));
        $base = str_pad(substr($base, 0, 40), 4, '0');
        $candidate = $base;

        for ($i = 1; User::withTrashed()->where('username', $candidate)->exists(); $i++) {
            $candidate = $base.$i;
        }

        return $candidate;
    }

    /** Delete the bearer token used for this request (no-op for cookie sessions). */
    private function revokeCurrentToken(Request $request): void
    {
        $token = $request->user()->currentAccessToken();

        if ($token && method_exists($token, 'delete')) {
            $token->delete();
        }
    }
}
