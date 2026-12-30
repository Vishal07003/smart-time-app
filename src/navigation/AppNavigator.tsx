import React, { useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../services/AuthContext';
import { FCMNotificationPayload, notificationService } from '../services/notificationService';
import { timetableService } from '../services/timetableService';
import { AuthNavigator } from './AuthNavigator';
import { TeacherNavigator } from './TeacherNavigator';

import { CompleteProfileScreen } from '../screens/auth/CompleteProfileScreen';
import { DashboardScreen } from '../screens/student/DashboardScreen';
import { TodayScreen } from '../screens/student/TodayScreen';
import { WeeklyTimetableScreen } from '../screens/student/WeeklyTimetableScreen';
import { ProfileScreen } from '../screens/student/ProfileScreen';
import { NotificationsScreen } from '../screens/student/NotificationsScreen';
import { TimetableSlotDetailScreen } from '../screens/student/TimetableSlotDetailScreen';
import { ExamsResultsScreen } from '../screens/student/ExamsResultsScreen';
import { TimetableSlotInfo } from '../types';
import { COLORS } from '../utils/constants';

type StudentTab =
  | 'DASHBOARD'
  | 'TODAY'
  | 'WEEKLY'
  | 'EXAMS'
  | 'PROFILE'
  | 'NOTIFICATIONS'
  | 'SLOT_DETAIL';

export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isProfileCompleted, isLoading, isInitializingAuth, user, studentProfile, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState<StudentTab>('DASHBOARD');
  const [previousTab, setPreviousTab] = useState<StudentTab>('DASHBOARD');
  const [selectedSlot, setSelectedSlot] = useState<TimetableSlotInfo | null>(null);
  const insets = useSafeAreaInsets();

  const handleSelectSlot = (slot: TimetableSlotInfo) => {
    setSelectedSlot(slot);
    setPreviousTab(currentTab);
    setCurrentTab('SLOT_DETAIL');
  };

  const handleOpenNotifications = () => {
    setPreviousTab(currentTab);
    setCurrentTab('NOTIFICATIONS');
  };

  const handleBackFromDetail = () => {
    setCurrentTab(
      previousTab === 'SLOT_DETAIL' || previousTab === 'NOTIFICATIONS'
        ? 'DASHBOARD'
        : previousTab
    );
    setSelectedSlot(null);
  };

  const handleBackFromNotifications = () => {
    setCurrentTab(previousTab === 'NOTIFICATIONS' ? 'DASHBOARD' : previousTab);
  };

  const [inAppBanner, setInAppBanner] = useState<{
    visible: boolean;
    title: string;
    body: string;
    payload?: FCMNotificationPayload;
  }>({ visible: false, title: '', body: '' });

  const pendingSlotNavRef = React.useRef<string | null>(null);
  const lastHandledTapRef = React.useRef<{ key: string; at: number } | null>(null);

  // Handle FCM Notification Tap / Open
  const handleNotificationTap = React.useCallback(async (payload: FCMNotificationPayload) => {
    const slotId = typeof payload?.slotId === 'string' ? payload.slotId.trim() : '';
    const tapKey = `${payload?.notificationId || ''}:${slotId}`;
    const now = Date.now();

    if (
      lastHandledTapRef.current &&
      lastHandledTapRef.current.key === tapKey &&
      now - lastHandledTapRef.current.at < 2000
    ) {
      return;
    }
    lastHandledTapRef.current = { key: tapKey, at: now };

    if (!slotId) {
      setPreviousTab(currentTab);
      setCurrentTab('NOTIFICATIONS');
      return;
    }

    if (pendingSlotNavRef.current === slotId) {
      return;
    }
    pendingSlotNavRef.current = slotId;

    try {
      const fullSlot = await timetableService.getSlotById(slotId);
      setSelectedSlot(fullSlot);
      setPreviousTab(currentTab);
      setCurrentTab('SLOT_DETAIL');
    } catch (err: any) {
      const isNotFound = err?.status === 404;
      setInAppBanner({
        visible: true,
        title: 'Class Details Unavailable',
        body: isNotFound
          ? 'This class slot is no longer available.'
          : 'Unable to load class details. Please try again.',
      });
      setPreviousTab(currentTab);
      setCurrentTab('NOTIFICATIONS');
    } finally {
      if (pendingSlotNavRef.current === slotId) {
        pendingSlotNavRef.current = null;
      }
    }
  }, [currentTab]);

  // Listen to FCM notification events (Foreground banner + Background/Quit taps)
  React.useEffect(() => {
    if (!isAuthenticated) return;

    // 1. Cold start / quit-state tap check
    notificationService.getInitialNotification().then(initial => {
      if (initial) {
        handleNotificationTap(initial);
      }
    });

    // 2. Background-to-foreground tap listener
    const unsubscribeOpened = notificationService.onNotificationOpened(payload => {
      handleNotificationTap(payload);
    });

    // 3. Foreground message listener: show elegant in-app banner
    const unsubscribeReceived = notificationService.onNotificationReceived(payload => {
      setInAppBanner({
        visible: true,
        title: payload.title || 'Notification',
        body: payload.body || '',
        payload,
      });

      // Auto dismiss banner after 5 seconds
      setTimeout(() => {
        setInAppBanner(prev => (prev.visible ? { ...prev, visible: false } : prev));
      }, 5000);
    });

    return () => {
      unsubscribeOpened();
      unsubscribeReceived();
    };
  }, [isAuthenticated, handleNotificationTap]);

  // Android hardware back button handler
  React.useEffect(() => {
    const onBackPress = () => {
      if (currentTab === 'SLOT_DETAIL') {
        handleBackFromDetail();
        return true;
      }
      if (currentTab === 'NOTIFICATIONS') {
        handleBackFromNotifications();
        return true;
      }
      if (currentTab !== 'DASHBOARD') {
        setCurrentTab('DASHBOARD');
        return true;
      }
      return false; // Exit app if already on DASHBOARD
    };

    const backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );
    return () => backSubscription.remove();
  }, [currentTab, previousTab]);

  if (isInitializingAuth || isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primaryLight} />
        <Text style={styles.loadingText}>Initializing SMART-TIME...</Text>
      </View>
    );
  }



  if (!isAuthenticated) {
    return <AuthNavigator />;
  }

  const userRole = (user?.role || '').toUpperCase();

  if (userRole === 'TEACHER') {
    return <TeacherNavigator />;
  }

  if (userRole !== 'STUDENT') {
    return (
      <View style={[styles.mainContainer, { paddingTop: insets.top, justifyContent: 'center', padding: 24 }]}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>
          Unsupported Account Role
        </Text>
        <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 16 }}>
          This mobile app supports Student and Teacher accounts only.
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: '#EF4444', paddingVertical: 12, borderRadius: 10, alignItems: 'center' }}
          onPress={logout}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Single-point controlled check:
  // Only show CompleteProfileScreen when the student genuinely has no StudentProfile record.
  // If studentProfile.id already exists on the server, never trap them on CompleteProfileScreen.
  if (!isProfileCompleted && !studentProfile?.id) {
    return (
      <View style={[styles.mainContainer, { paddingTop: insets.top }]}>
        <CompleteProfileScreen
          onBack={logout}
          onComplete={() => setCurrentTab('DASHBOARD')}
        />
      </View>
    );
  }

  const showBottomBar =
    currentTab !== 'SLOT_DETAIL' && currentTab !== 'NOTIFICATIONS';

  return (
    <View style={[styles.mainContainer, { paddingTop: insets.top }]}>
      {/* Screen Body */}
      <View style={styles.contentArea}>
        {currentTab === 'DASHBOARD' && (
          <DashboardScreen
            onNavigateTab={tab => setCurrentTab(tab)}
            onSelectSlot={handleSelectSlot}
            onOpenNotifications={handleOpenNotifications}
          />
        )}
        {currentTab === 'TODAY' && (
          <TodayScreen onSelectSlot={handleSelectSlot} />
        )}
        {currentTab === 'WEEKLY' && (
          <WeeklyTimetableScreen onSelectSlot={handleSelectSlot} />
        )}
        {currentTab === 'EXAMS' && <ExamsResultsScreen />}
        {currentTab === 'PROFILE' && <ProfileScreen />}
        {currentTab === 'NOTIFICATIONS' && (
          <NotificationsScreen onBack={handleBackFromNotifications} />
        )}
        {currentTab === 'SLOT_DETAIL' && selectedSlot && (
          <TimetableSlotDetailScreen
            slot={selectedSlot}
            onBack={handleBackFromDetail}
          />
        )}
      </View>

      {/* Modern Bottom Navigation Bar */}
      {showBottomBar && (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentTab('DASHBOARD')}
        >
          <Text style={[styles.navIcon, currentTab === 'DASHBOARD' && styles.activeNavIcon]}>
            🏠
          </Text>
          <Text style={[styles.navLabel, currentTab === 'DASHBOARD' && styles.activeNavLabel]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentTab('TODAY')}
        >
          <Text style={[styles.navIcon, currentTab === 'TODAY' && styles.activeNavIcon]}>
            📅
          </Text>
          <Text style={[styles.navLabel, currentTab === 'TODAY' && styles.activeNavLabel]}>
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentTab('WEEKLY')}
        >
          <Text style={[styles.navIcon, currentTab === 'WEEKLY' && styles.activeNavIcon]}>
            🗓️
          </Text>
          <Text style={[styles.navLabel, currentTab === 'WEEKLY' && styles.activeNavLabel]}>
            Weekly
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentTab('EXAMS')}
        >
          <Text style={[styles.navIcon, currentTab === 'EXAMS' && styles.activeNavIcon]}>
            🎓
          </Text>
          <Text style={[styles.navLabel, currentTab === 'EXAMS' && styles.activeNavLabel]}>
            Exams
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentTab('PROFILE')}
        >
          <Text style={[styles.navIcon, currentTab === 'PROFILE' && styles.activeNavIcon]}>
            👤
          </Text>
          <Text style={[styles.navLabel, currentTab === 'PROFILE' && styles.activeNavLabel]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Floating In-App Foreground Notification Banner */}
      {inAppBanner.visible && (
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.floatingBanner, { top: insets.top + 8 }]}
          onPress={() => {
            const payload = inAppBanner.payload;
            setInAppBanner({ visible: false, title: '', body: '' });
            if (payload) {
              handleNotificationTap(payload);
            }
          }}
        >
          <View style={styles.bannerIconContainer}>
            <Text style={styles.bannerIcon}>🔔</Text>
          </View>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {inAppBanner.title}
            </Text>
            <Text style={styles.bannerBody} numberOfLines={2}>
              {inAppBanner.body}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.bannerCloseBtn}
            onPress={() => setInAppBanner({ visible: false, title: '', body: '' })}
          >
            <Text style={styles.bannerCloseText}>✕</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentArea: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 4,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  navIcon: {
    fontSize: 20,
    opacity: 0.5,
  },
  activeNavIcon: {
    opacity: 1,
    transform: [{ scale: 1.08 }],
  },
  navLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 3,
  },
  activeNavLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  floatingBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    zIndex: 9999,
  },
  bannerIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  bannerIcon: {
    fontSize: 18,
  },
  bannerTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  bannerBody: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  bannerCloseBtn: {
    padding: 6,
  },
  bannerCloseText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
});

