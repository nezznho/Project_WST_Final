<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\AuthUserResource;
use App\Services\AuditLogger;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Shared authentication endpoints (used by every portal).
 *
 * SPA flow (Sanctum):
 *   1. GET  /sanctum/csrf-cookie   -> sets XSRF-TOKEN cookie
 *   2. POST /login                 -> starts the session
 *   3. GET  /api/v1/me             -> current user, roles, permissions
 */
class AuthController extends Controller
{
    public function __construct(private readonly AuthService $auth) {}

    public function login(LoginRequest $request): AuthUserResource
    {
        $user = $this->auth->login(
            $request,
            $request->string('login')->trim()->toString(),
            $request->string('password')->toString(),
            $request->boolean('remember'),
        );

        return new AuthUserResource($user->load('department'));
    }

    public function logout(Request $request): Response
    {
        $this->auth->logout($request);

        return response()->noContent();
    }

    public function me(Request $request): AuthUserResource
    {
        return new AuthUserResource($request->user()->load('department'));
    }

    public function changePassword(ChangePasswordRequest $request, AuditLogger $audit): JsonResponse
    {
        $user = $request->user();

        $user->forceFill([
            'password' => $request->string('password')->toString(),
            'must_change_password' => false,
        ])->save();

        $audit->log('password_changed', 'auth', $user, description: 'Changed own password');

        return response()->json(['message' => 'Password updated successfully.']);
    }
}
