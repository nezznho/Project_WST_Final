<?php

/*
|--------------------------------------------------------------------------
| HealthUP application config
|--------------------------------------------------------------------------
| Values that must exist before the database is seeded. Everything the
| MHO may want to change at runtime lives in the system_settings table.
*/

return [

    // Default Super Admin account created by the seeder
    'super_admin' => [
        'email' => env('SUPER_ADMIN_EMAIL', 'admin@healthup.local'),
        'username' => env('SUPER_ADMIN_USERNAME', 'superadmin'),
        'password' => env('SUPER_ADMIN_PASSWORD'),
    ],

    // Frontend URL (used in emails / signed links)
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // Barangays of Bongabong, Oriental Mindoro (validate the final list with the MHO / LGU)
    'barangays' => [
        'Anilao', 'Aplaya', 'Bagumbayan I', 'Bagumbayan II', 'Batangan', 'Bukal', 'Camantigue',
        'Carmundo', 'Cawayan', 'Dayhagan', 'Formon', 'Hagan', 'Hagupit', 'Ipil', 'Kaligtasan',
        'Labasan', 'Labonan', 'Libertad', 'Lisap', 'Luna', 'Malitbog', 'Mapang', 'Masaguisi',
        'Mina de Oro', 'Morente', 'Ogbot', 'Orconuma', 'Poblacion', 'Polusahi', 'Sagana',
        'San Isidro', 'San Jose', 'San Juan', 'Santa Cruz', 'Sigange', 'Tawas',
    ],

    // Laboratory requests older than this (and not released) count as overdue
    'lab_turnaround_target_hours' => 72,

];
