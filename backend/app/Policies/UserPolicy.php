<?php

namespace App\Policies;

use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Business rules for managing personnel accounts (beyond plain permissions):
 *  - nobody can deactivate or suspend their own account
 *  - a Super Admin cannot remove their own super_admin role
 *  - the LAST active Super Admin can never be deactivated or demoted
 */
class UserPolicy
{
    public function changeStatus(User $actor, User $target, string $newStatus): Response
    {
        if (! $actor->can('staff.deactivate')) {
            return Response::deny('You do not have permission to change account status.');
        }
        if ($newStatus !== User::STATUS_ACTIVE && $actor->is($target)) {
            return Response::deny('You cannot deactivate or suspend your own account.');
        }
        if ($newStatus !== User::STATUS_ACTIVE && $this->isLastActiveSuperAdmin($target)) {
            return Response::deny('This is the last active Super Admin and cannot be deactivated.');
        }

        return Response::allow();
    }

    public function changeRole(User $actor, User $target, string $newRole): Response
    {
        $removingSuperAdmin = $target->hasRole('super_admin') && $newRole !== 'super_admin';

        if ($removingSuperAdmin && $actor->is($target)) {
            return Response::deny('You cannot remove your own Super Admin role.');
        }
        if ($removingSuperAdmin && $this->isLastActiveSuperAdmin($target)) {
            return Response::deny('This is the last active Super Admin; assign another Super Admin first.');
        }

        return Response::allow();
    }

    private function isLastActiveSuperAdmin(User $target): bool
    {
        if (! $target->hasRole('super_admin') || ! $target->isActive()) {
            return false;
        }

        return User::role('super_admin')->active()->count() <= 1;
    }
}
