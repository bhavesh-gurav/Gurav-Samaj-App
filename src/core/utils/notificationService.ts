import { Alert, Platform } from 'react-native';

export interface LocalReminder {
    id: string;
    title: string;
    body: string;
    date: Date;
}

/**
 * Service to manage local reminders and layout the foundations for Firebase Cloud Messaging (FCM).
 * Gracefully logs alerts or prints reminder registers, preparing the hooks for production package additions.
 */
class NotificationService {
    private registeredReminders: LocalReminder[] = [];

    /**
     * Request permissions for user notifications.
     */
    async requestPermissions(): Promise<boolean> {
        console.log('[Notification] Requesting push notification permissions...');
        // Standard placeholder returning true. In production, this imports:
        // import * as Notifications from 'expo-notifications';
        // and calls Notifications.requestPermissionsAsync();
        return true;
    }

    /**
     * Schedule a local notification/reminder.
     */
    async scheduleReminder(reminder: LocalReminder): Promise<boolean> {
        console.log(`[Notification] Scheduling local reminder: "${reminder.title}" for ${reminder.date.toLocaleString()}`);
        
        // Prevent duplicate reminders
        if (this.registeredReminders.some(r => r.id === reminder.id)) {
            console.log('[Notification] Reminder already scheduled:', reminder.id);
            return true;
        }

        this.registeredReminders.push(reminder);

        if (Platform.OS === 'web') return true;

        // In a physical environment, if expo-notifications is added, trigger:
        // await Notifications.scheduleNotificationAsync({
        //     content: { title: reminder.title, body: reminder.body },
        //     trigger: reminder.date,
        // });

        Alert.alert(
            'Reminder Set / स्मरणपत्र सेट केले',
            `Reminder scheduled for: ${reminder.title}\nवेळ: ${reminder.date.toLocaleString()}`
        );

        return true;
    }

    /**
     * Cancel a scheduled local reminder.
     */
    async cancelReminder(reminderId: string): Promise<void> {
        console.log('[Notification] Cancelling reminder:', reminderId);
        this.registeredReminders = this.registeredReminders.filter(r => r.id !== reminderId);
    }

    /**
     * Get list of currently registered reminders.
     */
    getRegisteredReminders(): LocalReminder[] {
        return this.registeredReminders;
    }

    /**
     * Fetch Firebase Cloud Messaging (FCM) token for push notifications.
     */
    async getFCMToken(): Promise<string | null> {
        console.log('[Notification] Mocking FCM token retrieval...');
        return 'fcm_token_mock_123456_gurav_samaj_push_services';
    }
}

export const notificationService = new NotificationService();
