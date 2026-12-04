import { PermissionsAndroid, Platform } from 'react-native';
import {
  getMessaging,
  getToken,
  onMessage,
  onTokenRefresh,
  onNotificationOpenedApp,
  getInitialNotification,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { storage } from '../storage';
import { timetableService } from './timetableService';

export interface FCMNotificationPayload {
  title?: string;
  body?: string;
  notificationId?: string;
  slotId?: string;
  notificationType?: string;
  data?: Record<string, any>;
}

type NotificationHandler = (payload: FCMNotificationPayload) => void;


class NotificationService {
  private foregroundListener: (() => void) | null = null;
  private tokenRefreshListener: (() => void) | null = null;
  private notificationOpenedListener: (() => void) | null = null;
  private onNotificationReceivedHandlers: Set<NotificationHandler> = new Set();
  private onNotificationOpenedHandlers: Set<NotificationHandler> = new Set();
  private isInitialized = false;

  /**
   * Request notification permissions (POST_NOTIFICATIONS on Android 13+)
   */
  async requestPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          await storage.setFCMPermissionRequested(true);
          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        await storage.setFCMPermissionRequested(true);
        return true;
      }
      return false;
    } catch (e) {
      console.log('Error requesting push notification permission:', e);
      return false;
    }
  }

  /**
   * Initialize FCM for authenticated user session.
   * Gets token, registers with backend, and registers message listeners.
   */
  async init(isAuthenticated: boolean): Promise<void> {
    if (!isAuthenticated) {
      return;
    }

    try {
      // 1. Request permission if not asked before
      const hasAsked = await storage.getFCMPermissionRequested();
      if (!hasAsked) {
        await this.requestPermission();
      }

      // 2. Fetch and register FCM Token
      await this.syncTokenWithBackend();

      const messagingInstance = getMessaging();

      // 3. Listen for token refresh
      if (!this.tokenRefreshListener) {
        this.tokenRefreshListener = onTokenRefresh(messagingInstance, async (newToken: string) => {
          console.log('FCM token refreshed');
          await storage.setFCMToken(newToken);
          await this.registerTokenWithBackend(newToken);
        });
      }

      // 4. Foreground notification listener
      if (!this.foregroundListener) {
        this.foregroundListener = onMessage(messagingInstance, async (remoteMessage: RemoteMessage) => {
          console.log('FCM foreground message received');
          const payload = this.extractPayload(remoteMessage);
          this.notifyForegroundHandlers(payload);
        });
      }

      // 5. Notification opened from background
      if (!this.notificationOpenedListener) {
        this.notificationOpenedListener = onNotificationOpenedApp(messagingInstance, (remoteMessage: RemoteMessage) => {
          console.log('FCM app opened from background state');
          const payload = this.extractPayload(remoteMessage);
          this.notifyOpenedHandlers(payload);
        });
      }

      this.isInitialized = true;
    } catch (err) {
      console.log('FCM initialization info (offline/permissions):', err);
    }
  }

  /**
   * Check if app was opened from quit/cold-start state via FCM notification tap
   */
  async getInitialNotification(): Promise<FCMNotificationPayload | null> {
    try {
      const messagingInstance = getMessaging();
      const initialMessage = await getInitialNotification(messagingInstance);
      if (initialMessage) {
        return this.extractPayload(initialMessage);
      }
      return null;
    } catch (err) {
      console.log('FCM getInitialNotification error:', err);
      return null;
    }
  }

  /**
   * Sync active token with backend
   */
  async syncTokenWithBackend(): Promise<string | null> {
    try {
      const messagingInstance = getMessaging();
      const token = await getToken(messagingInstance);
      if (token) {
        await storage.setFCMToken(token);
        await this.registerTokenWithBackend(token);
        return token;
      }
    } catch (err) {
      console.log('FCM getToken error:', err);
    }
    return null;
  }


  private async registerTokenWithBackend(token: string): Promise<void> {
    try {
      await timetableService.registerFCMDevice(token);
    } catch (e) {
      // Backend registration failure shouldn't crash app
      console.log('Failed to register FCM device token with backend:', e);
    }
  }

  /**
   * Unregister token on user logout
   */
  async unregister(): Promise<void> {
    try {
      const token = await storage.getFCMToken();
      if (token) {
        try {
          await timetableService.unregisterFCMDevice(token);
        } catch (e) {
          console.log('Failed to unregister FCM token with backend:', e);
        }
      }
    } catch (err) {
      console.log('Error unregistering FCM device on logout:', err);
    } finally {
      // Clean up in-app listeners
      if (this.foregroundListener) {
        this.foregroundListener();
        this.foregroundListener = null;
      }
      if (this.tokenRefreshListener) {
        this.tokenRefreshListener();
        this.tokenRefreshListener = null;
      }
      if (this.notificationOpenedListener) {
        this.notificationOpenedListener();
        this.notificationOpenedListener = null;
      }
      this.isInitialized = false;
    }
  }

  onNotificationReceived(handler: NotificationHandler): () => void {
    this.onNotificationReceivedHandlers.add(handler);
    return () => {
      this.onNotificationReceivedHandlers.delete(handler);
    };
  }

  onNotificationOpened(handler: NotificationHandler): () => void {
    this.onNotificationOpenedHandlers.add(handler);
    return () => {
      this.onNotificationOpenedHandlers.delete(handler);
    };
  }

  private notifyForegroundHandlers(payload: FCMNotificationPayload) {
    this.onNotificationReceivedHandlers.forEach(handler => {
      try {
        handler(payload);
      } catch (e) {
        console.error('Error in foreground notification handler', e);
      }
    });
  }

  private notifyOpenedHandlers(payload: FCMNotificationPayload) {
    this.onNotificationOpenedHandlers.forEach(handler => {
      try {
        handler(payload);
      } catch (e) {
        console.error('Error in opened notification handler', e);
      }
    });
  }

  private extractPayload(remoteMessage: RemoteMessage): FCMNotificationPayload {
    const data = remoteMessage.data || {};
    return {
      title: remoteMessage.notification?.title || (data.title as string) || 'SMART-TIME Notification',
      body: remoteMessage.notification?.body || (data.body as string) || (data.message as string) || '',
      notificationId: (data.notification_id as string) || (data.id as string) || undefined,
      slotId: (data.slot_id as string) || (data.timetable_slot_id as string) || undefined,
      notificationType: (data.notification_type as string) || undefined,
      data,
    };
  }
}

export const notificationService = new NotificationService();

