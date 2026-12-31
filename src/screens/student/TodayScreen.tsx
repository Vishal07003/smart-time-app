import {
  CalendarDays,
  ChevronRight,
  MapPin,
  UserRound,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppButton, AppCard, AppText, LoadingIndicator } from '../../components/DesignSystem';
import { useAuth } from '../../services/AuthContext';
import { notificationService } from '../../services/notificationService';
import { timetableService } from '../../services/timetableService';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';
import { StudentDashboardData, TimetableSlotInfo } from '../../types';

interface TodayScreenProps {
  onSelectSlot?: (slot: TimetableSlotInfo) => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({ onSelectSlot }) => {
  const { studentProfile } = useAuth();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchToday = async () => {
    try {
      setError(null);
      const data = await timetableService.getDashboardData();
      setDashboard(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load today’s timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchToday();
    const unsubscribe = notificationService.onNotificationReceived(() => {
      fetchToday();
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchToday();
  };

  const divisionObj =
    studentProfile?.division && typeof studentProfile.division === 'object'
      ? studentProfile.division
      : null;

  const semesterLabel = studentProfile?.semester_number
    ? `Sem ${studentProfile.semester_number}`
    : (divisionObj as any)?.semester_number
    ? `Sem ${(divisionObj as any).semester_number}`
    : '';

  const divisionName = studentProfile?.division_name || divisionObj?.name || '';
  const hasPlacement = Boolean(studentProfile?.id || divisionName || semesterLabel);

  const classes = dashboard?.today?.classes || [];
  const currentIds = new Set((dashboard?.today?.current || []).map(c => c.id));
  const upcomingId = dashboard?.today?.upcoming?.[0]?.id || null;

  const dateLabel = dashboard?.today?.date
    ? `${dashboard.today.day || ''}, ${dashboard.today.date}`.replace(/^,\s*/, '')
    : new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });

  const subtitleParts = [
    dateLabel,
    semesterLabel,
    divisionName ? `Div ${divisionName}` : '',
  ].filter(Boolean);

  const getSlotRoom = (slot: TimetableSlotInfo) =>
    slot.laboratory?.name ||
    slot.laboratory?.lab_number ||
    slot.classroom?.name ||
    slot.classroom?.room_number ||
    '';

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <LoadingIndicator label="Loading today's timetable..." />
      </View>
    );
  }

  if (error && !dashboard) {
    return (
      <View style={styles.center}>
        <AppCard style={styles.stateCard}>
          <AppText variant="title" style={styles.stateTitle}>
            Unable to load timetable
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            {error}
          </AppText>
          <AppButton label="Retry" onPress={fetchToday} style={styles.retryBtn} />
        </AppCard>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.primary}
          colors={[Colors.primary]}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <AppText variant="sectionHeading">Today's Timetable</AppText>
          <AppText variant="caption" color={Colors.textSecondary} style={styles.subtitle}>
            {subtitleParts.join(' • ')}
          </AppText>
        </View>
        <View style={styles.countBadge}>
          <AppText variant="caption" color={Colors.primary} style={styles.countText}>
            {classes.length} {classes.length === 1 ? 'Class' : 'Classes'}
          </AppText>
        </View>
      </View>

      {!hasPlacement ? (
        <AppCard style={styles.emptyCard}>
          <CalendarDays size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            Academic placement pending
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Your program, semester, and division have not been assigned by your college staff yet.
          </AppText>
        </AppCard>
      ) : classes.length === 0 ? (
        <AppCard style={styles.emptyCard}>
          <CalendarDays size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            No classes scheduled today
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Check the Weekly tab to view your upcoming published schedule.
          </AppText>
        </AppCard>
      ) : (
        classes.map(slot => {
          const isLive = currentIds.has(slot.id);
          const isNext = !isLive && upcomingId === slot.id;
          const room = getSlotRoom(slot);

          return (
            <TouchableOpacity
              key={slot.id}
              activeOpacity={0.85}
              onPress={() => onSelectSlot && onSelectSlot(slot)}
              style={[
                styles.slotCard,
                isLive && styles.slotCardLive,
              ]}
            >
              <View style={styles.slotBody}>
                <View style={styles.metaTopRow}>
                  <AppText variant="caption" color={Colors.textSecondary} style={styles.timeText}>
                    {slot.start_time} – {slot.end_time}
                  </AppText>
                  <View style={styles.typePill}>
                    <AppText variant="caption" color={Colors.primary} style={styles.typePillText}>
                      {slot.session_type || 'Class'}
                    </AppText>
                  </View>
                  {isLive ? (
                    <View style={styles.livePill}>
                      <AppText variant="caption" color={Colors.success} style={styles.livePillText}>
                        LIVE NOW
                      </AppText>
                    </View>
                  ) : isNext ? (
                    <View style={styles.nextPill}>
                      <AppText variant="caption" color={Colors.primary} style={styles.nextPillText}>
                        UP NEXT
                      </AppText>
                    </View>
                  ) : null}
                </View>

                <AppText variant="title" style={styles.subjectTitle} numberOfLines={2}>
                  {slot.subject?.name || slot.subject?.code || 'Scheduled Class'}
                </AppText>

                <View style={styles.footerRow}>
                  <View style={styles.footerItem}>
                    <UserRound size={14} color={Colors.textSecondary} strokeWidth={2} />
                    <AppText variant="caption" color={Colors.textSecondary} numberOfLines={1}>
                      {slot.teacher_name || 'Faculty TBA'}
                    </AppText>
                  </View>
                  <View style={styles.footerItem}>
                    <MapPin size={14} color={Colors.textSecondary} strokeWidth={2} />
                    <AppText variant="caption" color={Colors.textSecondary} numberOfLines={1}>
                      {room || 'Room TBA'}
                    </AppText>
                  </View>
                </View>
              </View>

              <ChevronRight size={18} color={Colors.textMuted} strokeWidth={2} />
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.screenHorizontal,
    backgroundColor: Colors.background,
  },
  stateCard: { width: '100%', alignItems: 'center', padding: Spacing.xl },
  stateTitle: { marginBottom: Spacing.xs, textAlign: 'center' },
  stateBody: { textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { minWidth: 140 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  headerLeft: { flex: 1 },
  subtitle: { marginTop: 2 },
  countBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.pill,
  },
  countText: { fontWeight: '700' },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  emptyIcon: { marginBottom: Spacing.md },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  slotCardLive: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  slotBody: { flex: 1, marginRight: Spacing.sm },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  timeText: { fontWeight: '600' },
  typePill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  typePillText: { fontWeight: '600' },
  livePill: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  livePillText: { fontWeight: '700' },
  nextPill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  nextPillText: { fontWeight: '700' },
  subjectTitle: { marginBottom: Spacing.sm },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.lg,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
