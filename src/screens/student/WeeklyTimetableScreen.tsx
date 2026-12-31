import {
  CalendarRange,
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

const DAYS = [
  { key: 'MONDAY', label: 'Mon' },
  { key: 'TUESDAY', label: 'Tue' },
  { key: 'WEDNESDAY', label: 'Wed' },
  { key: 'THURSDAY', label: 'Thu' },
  { key: 'FRIDAY', label: 'Fri' },
  { key: 'SATURDAY', label: 'Sat' },
] as const;

interface WeeklyTimetableScreenProps {
  onSelectSlot?: (slot: TimetableSlotInfo) => void;
}

export const WeeklyTimetableScreen: React.FC<WeeklyTimetableScreenProps> = ({
  onSelectSlot,
}) => {
  const { studentProfile } = useAuth();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayKey = DAYS[new Date().getDay() - 1]?.key || 'MONDAY';
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);

  const fetchWeekly = async () => {
    try {
      setError(null);
      const data = await timetableService.getDashboardData();
      setDashboard(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load weekly timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWeekly();
    const unsubscribe = notificationService.onNotificationReceived(() => {
      fetchWeekly();
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchWeekly();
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
  const subtitleParts = [semesterLabel, divisionName ? `Div ${divisionName}` : ''].filter(Boolean);

  const allSlots: TimetableSlotInfo[] = dashboard?.weekly_timetable || [];
  const daySlots = allSlots
    .filter(s => (s.day || '').toUpperCase() === selectedDay)
    .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

  const getSlotRoom = (slot: TimetableSlotInfo) =>
    slot.laboratory?.name ||
    slot.laboratory?.lab_number ||
    slot.classroom?.name ||
    slot.classroom?.room_number ||
    '';

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <LoadingIndicator label="Loading weekly timetable..." />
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
          <AppButton label="Retry" onPress={fetchWeekly} style={styles.retryBtn} />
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
        <AppText variant="sectionHeading">Weekly Timetable</AppText>
        <AppText variant="caption" color={Colors.textSecondary} style={styles.subtitle}>
          {subtitleParts.length > 0 ? subtitleParts.join(' • ') : 'Academic placement pending'}
        </AppText>
      </View>

      {/* Weekday Selector */}
      <View style={styles.dayRow}>
        {DAYS.map(day => {
          const isSelected = selectedDay === day.key;
          return (
            <TouchableOpacity
              key={day.key}
              activeOpacity={0.8}
              onPress={() => setSelectedDay(day.key)}
              style={[styles.dayPill, isSelected && styles.dayPillActive]}
            >
              <AppText
                variant="caption"
                color={isSelected ? Colors.surface : Colors.textSecondary}
                style={isSelected ? styles.dayTextActive : styles.dayText}
              >
                {day.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {!hasPlacement ? (
        <AppCard style={styles.emptyCard}>
          <CalendarRange size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            Academic placement pending
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Your program, semester, and division have not been assigned by your college staff yet.
          </AppText>
        </AppCard>
      ) : daySlots.length === 0 ? (
        <AppCard style={styles.emptyCard}>
          <CalendarRange size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            No classes on {DAYS.find(d => d.key === selectedDay)?.label}
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Select another day to view your published schedule.
          </AppText>
        </AppCard>
      ) : (
        daySlots.map(slot => {
          const room = getSlotRoom(slot);
          return (
            <TouchableOpacity
              key={slot.id}
              activeOpacity={0.85}
              onPress={() => onSelectSlot && onSelectSlot(slot)}
              style={styles.slotCard}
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
  header: { marginBottom: Spacing.lg },
  subtitle: { marginTop: 2 },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    marginBottom: Spacing.xl,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  dayPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayText: { fontWeight: '600' },
  dayTextActive: { fontWeight: '700' },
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
  slotBody: { flex: 1, marginRight: Spacing.sm },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
