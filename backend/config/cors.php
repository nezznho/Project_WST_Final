<?php

/*
|--------------------------------------------------------------------------
| CORS for the HealthUP SPA
|--------------------------------------------------------------------------
| The React app (FRONTEND_URL, e.g. http://localhost:5173) calls this API
| with cookies, so credentials must be allowed and the origin must be
| explicit (a "*" origin is not allowed together with credentials).
*/

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout', 'branding', 'branding/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_filter(explode(',', env('CORS_ALLOWED_ORIGINS', env('FRONTEND_URL', 'http://localhost:5173')))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Content-Disposition'],

    'max_age' => 0,

    'supports_credentials' => true,

];
