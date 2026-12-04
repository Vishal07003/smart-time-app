import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SlotCard } from '../../components/SlotCard';
import { Badge, Card } from '../../components/UIComponents';
import { notificationService } from '../../services/notificationService';
import { useAuth } from '../../services/AuthContext';

import { timetableService } from '../../services/timetableService';
import { StudentDashboardData } from '../../types';
import { COLORS } from '../../utils/constants';

interface DashboardScreenProps {
  onNavigateTab: (tab: 'DASHBOARD' | 'TODAY' | 'WEEKLY' | 'PROFILE') => void;
  onSelectSlot?: (slot: any) => void;
  onOpenNotifications?: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigateTab,
  onSelectSlot,
  onOpenNotifications,
}) => {
  const { user, studentProfile } = useAuth();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setError(null);
      const data = await timetableService.getDashboardData();
      setDashboard(data);
    } catch (err: any) {
      setError(err.message || 'Could not load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();

    const unsubscribe = notificationService.onNotificationReceived(() => {
      fetchDashboard();
    });

    return () => {
      unsubscribe();
    };
  }, []);


  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`
    : user?.username || 'Student';

  const divisionName =
    studentProfile?.division_name ||
    (typeof studentProfile?.division === 'object' && studentProfile?.division?.name) ||
    'Class';
  const batchName =
    studentProfile?.batch_name
      ? ` • Batch ${studentProfile.batch_name}`
      : typeof studentProfile?.batch === 'object' && studentProfile?.batch?.name
      ? ` • Batch ${studentProfile.batch.name}`
      : '';

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primaryLight} />
        <Text style={styles.loadingText}>Fetching schedule & updates...</Text>
      </View>
    );
  }

  const currentClass = dashboard?.today?.current?.[0] || dashboard?.summary?.current_class;
  const nextClasses = dashboard?.today?.upcoming || [];
  const rescheduledClasses = dashboard?.rescheduled_classes || [];
  const notifications = dashboard?.notifications?.items || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primaryLight}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* Top Greeting Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.welcomeGreeting}>HELLO,</Text>
          <Text style={styles.userName} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.divisionBadge}>
            {divisionName}
            {batchName}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {onOpenNotifications && (
            <TouchableOpacity
              style={styles.bellButton}
              onPress={onOpenNotifications}
              activeOpacity={0.7}
            >
              <Text style={styles.bellIcon}>🔔</Text>
              {(dashboard?.notifications?.unread_count ?? 0) > 0 && (
                <View style={styles.unreadBadgeDot}>
                  <Text style={styles.unreadBadgeText}>
                    {dashboard!.notifications.unread_count > 9
                      ? '9+'
                      : dashboard!.notifications.unread_count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => onNavigateTab('PROFILE')}
          >
            <Text style={styles.avatarText}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity onPress={fetchDashboard} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>
            {dashboard?.summary?.today_classes_count ?? 0}
          </Text>
          <Text style={styles.metricLabel}>Today's Classes</Text>
        </Card>

        <Card style={styles.metricCard}>
          <Text style={[styles.metricNumber, { color: COLORS.secondary }]}>
            {dashboard?.summary?.upcoming_classes_count ?? 0}
          </Text>
          <Text style={styles.metricLabel}>Upcoming</Text>
        </Card>

        <Card style={styles.metricCard}>
          <Text style={[styles.metricNumber, { color: COLORS.accent }]}>
            {dashboard?.summary?.today_rescheduled_classes_count ?? 0}
          </Text>
          <Text style={styles.metricLabel}>Rescheduled</Text>
        </Card>
      </View>

      {/* Current Live Class Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Current Class</Text>
        </View>

        {currentClass ? (
          <SlotCard
            slot={currentClass}
            isCurrent
            onPress={onSelectSlot ? () => onSelectSlot(currentClass) : undefined}
          />
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>☕</Text>
            <Text style={styles.emptyTitle}>No Class in Session Right Now</Text>
            <Text style={styles.emptySubtitle}>
              You have no active lecture or lab occurring at this time.
            </Text>
          </Card>
        )}
      </View>

      {/* Next Upcoming Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Up Next Today</Text>
          <TouchableOpacity onPress={() => onNavigateTab('TODAY')}>
            <Text style={styles.seeAllText}>View All ({dashboard?.today?.classes?.length || 0})</Text>
          </TouchableOpacity>
        </View>

        {nextClasses.length > 0 ? (
          nextClasses.slice(0, 2).map(slot => (
            <SlotCard
              key={slot.id}
              slot={slot}
              onPress={onSelectSlot ? () => onSelectSlot(slot) : undefined}
            />
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No More Upcoming Classes Today</Text>
            <Text style={styles.emptySubtitle}>
              All scheduled lectures for today have completed.
            </Text>
          </Card>
        )}
      </View>

      {/* Rescheduled Classes Alert */}
      {rescheduledClasses.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Important Reschedules</Text>
            <Badge label={`${rescheduledClasses.length} UPDATES`} type="RESCHEDULED" />
          </View>

          {rescheduledClasses.slice(0, 3).map(reschedule => (
            <Card key={reschedule.id} style={styles.rescheduleCard}>
              <View style={styles.rescheduleHeader}>
                <Text style={styles.rescheduleDay}>{reschedule.new_day}</Text>
                <Text style={styles.rescheduleTime}>
                  {reschedule.new_start_time} - {reschedule.new_end_time}
                </Text>
              </View>
              <Text style={styles.rescheduleSubject}>
                {reschedule.original_slot?.subject?.name || 'Academic Class'}
              </Text>
              <Text style={styles.rescheduleReason}>
                {reschedule.reason ? `Reason: ${reschedule.reason}` : 'Rescheduled by faculty/staff'}
              </Text>
              {reschedule.new_room && (
                <Text style={styles.rescheduleRoom}>📍 Room: {reschedule.new_room}</Text>
              )}
            </Card>
          ))}
        </View>
      )}

      {/* Recent Notifications */}
      {notifications.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notifications</Text>
            {dashboard?.notifications?.unread_count ? (
              <Badge label={`${dashboard.notifications.unread_count} NEW`} type="DEFAULT" />
            ) : null}
          </View>

          {notifications.slice(0, 3).map(notif => (
            <Card key={notif.id} style={[styles.notifCard, !notif.is_read && styles.unreadNotif]}>
              <Text style={styles.notifTitle}>{notif.title}</Text>
              <Text style={styles.notifMsg}>{notif.message}</Text>
              <Text style={styles.notifDate}>
                {new Date(notif.created_at).toLocaleDateString()}
              </Text>
            </Card>
          ))}
        </View>
      )}

      {/* Quick Access Action Grid */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={styles.quickActionBtn}
            onPress={() => onNavigateTab('TODAY')}
          >
            <Text style={styles.quickIcon}>📅</Text>
            <Text style={styles.quickLabel}>Today's Schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionBtn}
            onPress={() => onNavigateTab('WEEKLY')}
          >
            <Text style={styles.quickIcon}>🗓️</Text>
            <Text style={styles.quickLabel}>Weekly Timetable</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 8,
  },
  welcomeGreeting: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryLight,
    letterSpacing: 1.5,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  divisionBadge: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    position: 'relative',
  },
  bellIcon: {
    fontSize: 20,
  },
  unreadBadgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  unreadBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  avatarButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  errorText: {
    color: '#F87171',
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  pendingProfileCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    marginBottom: 16,
    padding: 16,
  },
  pendingProfileHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pendingProfileIcon: {
    fontSize: 24,
  },
  pendingProfileTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pendingProfileDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  refreshStatusBtn: {
    alignSelf: 'flex-end',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  refreshStatusBtnText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '700',
  },
  retryBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  metricNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryLight,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  emptySubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  rescheduleCard: {
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    backgroundColor: '#FFFBEB',
    borderColor: '#FEF3C7',
  },
  rescheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  rescheduleDay: {
    color: COLORS.accent,
    fontWeight: '700',
    fontSize: 12,
  },
  rescheduleTime: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  rescheduleSubject: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  rescheduleReason: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  rescheduleRoom: {
    color: COLORS.primaryLight,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  notifCard: {
    marginBottom: 8,
  },
  unreadNotif: {
    borderColor: '#C7D2FE',
    backgroundColor: '#EEF2FF',
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  notifMsg: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  notifDate: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  quickGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  quickActionBtn: {
    flex: 1,
    marginHorizontal: 4,
    backgroundColor: COLORS.cardBg,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  quickIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  quickLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
