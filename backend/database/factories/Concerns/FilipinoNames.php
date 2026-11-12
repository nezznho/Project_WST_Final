<?php

namespace Database\Factories\Concerns;

/** Common Filipino given names and surnames so seeded data looks local. */
trait FilipinoNames
{
    protected static array $maleNames = ['Juan', 'Jose', 'Mark', 'John Paul', 'Christian', 'Rodel', 'Ramon', 'Carlo', 'Miguel', 'Angelo', 'Joshua', 'Renato', 'Emmanuel', 'Danilo', 'Rogelio', 'Jerome', 'Paolo', 'Noel', 'Arnel', 'Romeo', 'Efren', 'Benjie', 'Kenneth', 'Jayson', 'Ronaldo'];

    protected static array $femaleNames = ['Maria', 'Ana', 'Kristine', 'Jasmine', 'Angelica', 'Rosario', 'Liza', 'Marites', 'Jocelyn', 'Princess', 'Camille', 'Joy', 'Lorna', 'Teresita', 'Erlinda', 'Shiela', 'Rowena', 'Mae', 'Nicole', 'Grace', 'Divina', 'Cristina', 'Analyn', 'Mylene', 'Precious'];

    protected static array $surnames = ['Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Bautista', 'Villanueva', 'Ramos', 'Aquino', 'Castillo', 'Rivera', 'Navarro', 'Fernandez', 'Gonzales', 'Torres', 'Flores', 'Mercado', 'Del Rosario', 'Manalo', 'Salazar', 'Pascual', 'Dimaculangan', 'Macaraeg', 'Panganiban', 'Magbanua', 'Fajardo', 'Aguilar', 'Soriano', 'Valdez', 'Cabrera', 'Lumbres', 'Marasigan', 'Umali', 'Gutierrez', 'Ilagan'];

    protected function filipinoFirstName(string $sex): string
    {
        return fake()->randomElement($sex === 'male' ? static::$maleNames : static::$femaleNames);
    }

    protected function filipinoSurname(): string
    {
        return fake()->randomElement(static::$surnames);
    }

    protected function mobileNumber(): string
    {
        return '09'.fake()->randomElement(['17', '18', '27', '35', '56', '67', '77', '95', '98', '99']).fake()->numerify('#######');
    }
}
