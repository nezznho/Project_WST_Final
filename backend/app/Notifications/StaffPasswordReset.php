<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Sent when the Super Admin resets a staff password. */
class StaffPasswordReset extends Notification
{
    public function __construct(private readonly string $temporaryPassword) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your HealthUP password was reset')
            ->greeting("Good day, {$notifiable->first_name}!")
            ->line('Your HealthUP password was reset by the system administrator.')
            ->line("Temporary password: {$this->temporaryPassword}")
            ->line('You will be asked to set a new password when you sign in.')
            ->action('Sign in to HealthUP', rtrim(config('healthup.frontend_url'), '/').'/login');
    }
}
