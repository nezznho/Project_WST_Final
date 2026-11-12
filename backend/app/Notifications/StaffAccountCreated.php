<?php

namespace App\Notifications;

use App\Services\SettingsService;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Emailed invite for a new staff account (temporary password + must change on first login). */
class StaffAccountCreated extends Notification
{
    public function __construct(private readonly string $temporaryPassword) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $office = app(SettingsService::class)->get('general.mho_name', 'MHO Bongabong');

        return (new MailMessage)
            ->subject('Your HealthUP staff account')
            ->greeting("Good day, {$notifiable->first_name}!")
            ->line("A HealthUP account has been created for you by the {$office}.")
            ->line("Username: {$notifiable->username}")
            ->line("Temporary password: {$this->temporaryPassword}")
            ->line('You will be asked to set a new password the first time you sign in.')
            ->action('Sign in to HealthUP', rtrim(config('healthup.frontend_url'), '/').'/login');
    }
}
