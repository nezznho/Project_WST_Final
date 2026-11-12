<?php

namespace App\Services\Admin;

use App\Models\NotificationLog;
use App\Models\User;
use App\Notifications\StaffAccountCreated;
use App\Notifications\StaffPasswordReset;
use App\Services\AuditLogger;
use App\Support\Mask;
use App\Support\PermissionCatalog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Personnel accounts (staff and Super Admins) managed by the Super Admin.
 */
class StaffService
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * @return array{0: User, 1: ?string} the user and, for invites, the generated temporary password
     */
    public function create(array $data, User $actor): array
    {
        $temporaryPassword = null;

        if (($data['password_mode'] ?? 'manual') === 'invite') {
            $temporaryPassword = $this->generatePassword();
            $data['password'] = $temporaryPassword;
            $data['must_change_password'] = true;
        }

        $role = $data['role'];

        $user = DB::transaction(function () use ($data, $role) {
            $user = User::create([
                ...collect($data)->only([
                    'first_name', 'middle_name', 'last_name', 'suffix', 'email', 'username',
                    'contact_number', 'department_id', 'position', 'employee_id', 'password',
                ])->all(),
                'user_type' => $role === 'super_admin' ? User::TYPE_SUPER_ADMIN : User::TYPE_STAFF,
                'status' => User::STATUS_ACTIVE,
                'must_change_password' => (bool) ($data['must_change_password'] ?? true),
                'email_verified_at' => now(),
            ]);
            $user->assignRole($role);

            return $user;
        });

        $this->audit->log('role_assigned', 'staff', $user, [], ['role' => $role], "Assigned role \"{$role}\" to {$user->full_name}");

        if ($temporaryPassword) {
            $this->notify($user, new StaffAccountCreated($temporaryPassword), 'staff_account_created');
        }

        return [$user->load('department', 'roles'), $temporaryPassword];
    }

    public function update(User $user, array $data, User $actor): User
    {
        $newRole = $data['role'] ?? null;
        $currentRole = $user->getRoleNames()->first();

        if ($newRole && $newRole !== $currentRole) {
            Gate::forUser($actor)->authorize('changeRole', [$user, $newRole]);
        }

        DB::transaction(function () use ($user, $data, $newRole, $currentRole) {
            $user->update(collect($data)->only([
                'first_name', 'middle_name', 'last_name', 'suffix', 'email', 'username',
                'contact_number', 'department_id', 'position', 'employee_id',
            ])->all());

            if ($newRole && $newRole !== $currentRole) {
                $user->syncRoles([$newRole]);
                $user->update(['user_type' => $newRole === 'super_admin' ? User::TYPE_SUPER_ADMIN : User::TYPE_STAFF]);

                if ($newRole === 'super_admin') {
                    // Least privilege: Super Admins never hold confidential program access
                    $user->revokePermissionTo(array_intersect(PermissionCatalog::SUPER_ADMIN_EXCLUDED, $user->getDirectPermissions()->pluck('name')->all()));
                }

                $this->audit->log('role_changed', 'staff', $user, ['role' => $currentRole], ['role' => $newRole], "Changed role of {$user->full_name}");
            }
        });

        return $user->fresh(['department', 'roles', 'permissions']);
    }

    public function changeStatus(User $user, string $status, ?string $reason, User $actor): User
    {
        Gate::forUser($actor)->authorize('changeStatus', [$user, $status]);

        $old = $user->status;
        $user->forceFill(['status' => $status])->save();

        // Unlock on reactivation
        if ($status === User::STATUS_ACTIVE) {
            $user->forceFill(['failed_login_attempts' => 0, 'locked_until' => null])->save();
        } else {
            // End their open sessions right away
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        $this->audit->log(
            $status === User::STATUS_ACTIVE ? 'reactivated' : 'deactivated', 'staff', $user,
            ['status' => $old], ['status' => $status, 'reason' => $reason],
            ucfirst($status === User::STATUS_ACTIVE ? 'reactivated' : $status)." account of {$user->full_name}",
        );

        return $user->fresh(['department', 'roles']);
    }

    /** Generates a temporary password, forces a change on next login and unlocks the account. */
    public function resetPassword(User $user, bool $sendEmail): string
    {
        $temporary = $this->generatePassword();

        $user->forceFill([
            'password' => $temporary,
            'must_change_password' => true,
            'failed_login_attempts' => 0,
            'locked_until' => null,
        ])->save();

        DB::table('sessions')->where('user_id', $user->id)->delete();

        $this->audit->log('password_reset', 'staff', $user, description: "Reset password of {$user->full_name}");

        if ($sendEmail) {
            $this->notify($user, new StaffPasswordReset($temporary), 'staff_password_reset');
        }

        return $temporary;
    }

    /** Direct permission overrides on top of the user's role. */
    public function syncDirectPermissions(User $user, array $permissions): User
    {
        if ($user->hasRole('super_admin') && array_intersect($permissions, PermissionCatalog::SUPER_ADMIN_EXCLUDED)) {
            throw ValidationException::withMessages([
                'permissions' => 'Super Admin accounts cannot be given confidential program access (least privilege).',
            ]);
        }

        $old = $user->getDirectPermissions()->pluck('name')->sort()->values()->all();
        $user->syncPermissions($permissions);
        $new = collect($permissions)->sort()->values()->all();

        $this->audit->log('permissions_changed', 'staff', $user, ['permissions' => $old], ['permissions' => $new], "Updated direct permissions of {$user->full_name}");

        return $user->fresh(['department', 'roles', 'permissions']);
    }

    /** 12 characters, always containing upper, lower and a digit. */
    private function generatePassword(): string
    {
        return Str::upper(Str::random(3)).Str::lower(Str::random(5)).random_int(1000, 9999);
    }

    private function notify(User $user, $notification, string $templateKey): void
    {
        $status = 'sent';
        $error = null;

        try {
            $user->notify($notification);
        } catch (Throwable $e) {
            $status = 'failed';
            $error = mb_substr($e->getMessage(), 0, 250);
            report($e);
        }

        NotificationLog::create([
            'template_key' => $templateKey, 'channel' => 'email', 'recipient' => Mask::email($user->email),
            'user_id' => $user->id, 'subject' => 'HealthUP account', 'status' => $status, 'error' => $error, 'sent_at' => now(),
        ]);
    }
}
