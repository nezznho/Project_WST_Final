<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * New staff accounts can be flagged "must change password on first login".
 * Until they do, every protected route except /me and /me/password returns 403
 * with code PASSWORD_CHANGE_REQUIRED, and the SPA redirects to the change-password page.
 */
class EnsurePasswordIsChanged
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->must_change_password) {
            return response()->json([
                'message' => 'You must change your password before continuing.',
                'code' => 'PASSWORD_CHANGE_REQUIRED',
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
