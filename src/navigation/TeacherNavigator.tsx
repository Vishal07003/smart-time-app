import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, LayoutDashboard, User } from 'lucide-react-native';
import { TeacherDashboardScreen } from '../screens/teacher/TeacherDashboardScreen';
import { TeacherTimetableScreen } from '../screens/teacher/TeacherTimetableScreen';
import { TeacherProfileScreen } from '../screens/teacher/TeacherProfileScreen';
import { TeacherLeaveScreen } from '../screens/teacher/TeacherLeaveScreen';
import { TeacherAssignmentsScreen } from '../screens/teacher/TeacherAssignmentsScreen';
import { TeacherAttendanceHistoryScreen } from '../screens/teacher/TeacherAttendanceHistoryScreen';
import { TeacherAttendanceScreen } from '../screens/teacher/TeacherAttendanceScreen';
import { NotificationsScreen } from '../screens/student/NotificationsScreen';
import {
  FCMNotificationPayload,
  notificationService,
} from '../services/notificationService';
import { COLORS, SPACING } from '../utils/constants';

type TeacherTab = 'DASHBOARD' | 'TIMETABLE' | 'PROFILE';
type TeacherSubScreen = 'NONE' | 'NOTIFICATIONS' | 'LEAVES' | 'ASSIGNMENTS' | 'ATTENDANCE' | 'ATTENDANCE_HISTORY';

export const TeacherNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TeacherTab>('DASHBOARD');
  const [subScreen, setSubScreen] = useState<TeacherSubScreen>('NONE');
  const [attendanceSlotId, setAttendanceSlotId] = useState<string | null>(null);

  useEffect(() => {
    const handleNotificationTap = (payload: FCMNotificationPayload) => {
      const type = String(payload?.notificationType || payload?.data?.notification_type || '').toUpperCase();
      if (
        type.includes('TIMETABLE') ||
        type.includes('RESCHEDULE') ||
        type.includes('SUBSTITUT') ||
        type.includes('ROOM')
      ) {
        setSubScreen('NONE');
        setTab('TIMETABLE');
      } else {
        setSubScreen('NOTIFICATIONS');
      }
    };

    notificationService.getInitialNotification().then(initial => {
      if (initial) handleNotificationTap(initial);
    });

    const unsubscribeOpened = notificationService.onNotificationOpened(handleNotificationTap);
    return () => {
      unsubscribeOpened();
    };
  }, []);

  useEffect(() => {
    if (subScreen === 'NONE') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSubScreen('NONE');
      return true;
    });
    return () => sub.remove();
  }, [subScreen]);

  if (subScreen !== 'NONE') {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar barStyle="dark-content" />
        {subScreen === 'NOTIFICATIONS' ? (
          <NotificationsScreen onBack={() => setSubScreen('NONE')} />
        ) : subScreen === 'LEAVES' ? (
          <TeacherLeaveScreen onBack={() => setSubScreen('NONE')} />
        ) : subScreen === 'ATTENDANCE' && attendanceSlotId ? (
          <TeacherAttendanceScreen
            slotId={attendanceSlotId}
            onBack={() => {
              setAttendanceSlotId(null);
              setSubScreen('NONE');
            }}
          />
        ) : subScreen === 'ATTENDANCE_HISTORY' ? (
          <TeacherAttendanceHistoryScreen onBack={() => setSubScreen('NONE')} />
        ) : (
          <TeacherAssignmentsScreen onBack={() => setSubScreen('NONE')} />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.body}>
        {tab === 'DASHBOARD' ? (
          <TeacherDashboardScreen
            onOpenProfile={() => setTab('PROFILE')}
            onOpenNotifications={() => setSubScreen('NOTIFICATIONS')}
            onMarkAttendance={slotId => {
              setAttendanceSlotId(slotId);
              setSubScreen('ATTENDANCE');
            }}
          />
        ) : tab === 'TIMETABLE' ? (
          <TeacherTimetableScreen />
        ) : (
          <TeacherProfileScreen
            onOpenLeaves={() => setSubScreen('LEAVES')}
            onOpenAssignments={() => setSubScreen('ASSIGNMENTS')}
          />
        )}
      </View>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setTab('DASHBOARD')}
          activeOpacity={0.75}
        >
          <LayoutDashboard
            size={20}
            color={tab === 'DASHBOARD' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.navLabel, tab === 'DASHBOARD' && styles.activeNavLabel]}>
            Dashboard
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setTab('TIMETABLE')}
          activeOpacity={0.75}
        >
          <Calendar
            size={20}
            color={tab === 'TIMETABLE' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.navLabel, tab === 'TIMETABLE' && styles.activeNavLabel]}>
            Timetable
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setTab('PROFILE')}
          activeOpacity={0.75}
        >
          <User
            size={20}
            color={tab === 'PROFILE' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.navLabel, tab === 'PROFILE' && styles.activeNavLabel]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { flex: 1 },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    paddingTop: 10,
  },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 4 },
  navLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  activeNavLabel: { color: COLORS.primary },
});
