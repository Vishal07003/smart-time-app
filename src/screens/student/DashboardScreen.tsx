import {
  Bell,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  FileText,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppButton, AppCard, AppText } from '../../components/DesignSystem';
import { DashboardSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../services/AuthContext';
import { notificationService } from '../../services/notificationService';
import { timetableService } from '../../services/timetableService';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';
import { StudentDashboardData } from '../../types';

interface DashboardScreenProps {
  onNavigateTab: (tab: 'DASHBOARD' | 'TODAY' | 'WEEKLY' | 'EXAMS' | 'PROFILE') => void;
  onSelectSlot?: (slot: any) => void;
  onOpenNotifications?: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigateTab,
  onSelectSlot,
  onOpenNotifications,
}) => {
  const { user, studentProfile, refreshProfile } = useAuth();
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
      setError(err?.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    if (!studentProfile?.division_name) {
      refreshProfile();
    }
    const unsubscribe = notificationService.onNotificationReceived(() => {
      fetchDashboard();
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    refreshProfile();
    fetchDashboard();
  };

  const fullName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : user?.username || 'Student';

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('');

  const divisionObj =
    studentProfile?.division && typeof studentProfile.division === 'object'
      ? studentProfile.division
      : null;

  const programName =
    studentProfile?.program_name ||
    (divisionObj as any)?.program_name ||
    '';

  const semesterLabel =
    studentProfile?.semester_number
      ? `Semester ${studentProfile.semester_number}`
      : (divisionObj as any)?.semester_number
      ? `Semester ${(divisionObj as any).semester_number}`
      : '';

  const divisionName =
    studentProfile?.division_name ||
    divisionObj?.name ||
    '';

  const getSlotTitle = (slot: any) =>
    slot?.subject?.name || slot?.subject?.code || 'Scheduled Class';

  const getSlotRoom = (slot: any) =>
    slot?.laboratory?.name ||
    slot?.laboratory?.lab_number ||
    slot?.classroom?.name ||
    slot?.classroom?.room_number ||
    '';

  const hasPlacement = Boolean(programName || semesterLabel || divisionName);
  const subtitleParts = [programName, semesterLabel, divisionName ? `Div ${divisionName}` : ''].filter(Boolean);

  if (loading && !refreshing) {
    return <DashboardSkeleton />;
  }

  if (error && !dashboard) {
    return (
      <View style={styles.center}>
        <AppCard style={styles.stateCard}>
          <AppText variant="title" style={styles.stateTitle}>
            Unable to load dashboard
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            {error}
          </AppText>
          <AppButton label="Retry" onPress={fetchDashboard} style={styles.retryBtn} />
        </AppCard>
      </View>
    );
  }

  const toMinutes = (timeStr?: string): number | null => {
    if (!timeStr) return null;
    const parts = timeStr.split(':').map(Number);
    if (parts.length < 2 || parts.some(Number.isNaN)) return null;
    return parts[0] * 60 + parts[1];
  };

  const todayClasses = [...(dashboard?.today?.classes || [])].sort((a, b) =>
    (a.start_time || '').localeCompare(b.start_time || '')
  );

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const localCurrent =
    todayClasses.find(slot => {
      const s = toMinutes(slot.start_time);
      const e = toMinutes(slot.end_time);
      return s !== null && e !== null && s <= nowMinutes && nowMinutes < e;
    }) || null;

  const currentClass =
    dashboard?.today?.current?.[0] ||
    dashboard?.summary?.current_class ||
    localCurrent ||
    null;

  const localUpcoming =
    todayClasses.find(slot => {
      if (currentClass && slot.id === currentClass.id) return false;
      const s = toMinutes(slot.start_time);
      return s !== null && s > nowMinutes;
    }) || null;

  const upcomingClass =
    dashboard?.today?.upcoming?.find(s => !currentClass || s.id !== currentClass.id) ||
    localUpcoming ||
    null;

  const unreadCount = dashboard?.notifications?.unread_count || 0;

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
          <View style={styles.avatar}>
            <AppText variant="label" color={Colors.primary} style={styles.avatarText}>
              {initials || 'ST'}
            </AppText>
          </View>
          <View style={styles.headerMeta}>
            <AppText variant="title" numberOfLines={1}>
              {fullName}
            </AppText>
            <AppText variant="caption" color={Colors.textSecondary} numberOfLines={1}>
              {subtitleParts.length > 0 ? subtitleParts.join(' • ') : 'Academic placement pending'}
            </AppText>
          </View>
        </View>

        {onOpenNotifications ? (
          <TouchableOpacity
            onPress={onOpenNotifications}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={styles.iconBtn}
          >
            <Bell size={20} color={Colors.textPrimary} strokeWidth={2} />
            {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Academic Information Card */}
      <View style={styles.academicCard}>
        {hasPlacement ? (
          <>
            <AppText variant="caption" color={Colors.textSecondary} style={styles.academicLabel}>
              Academic Program
            </AppText>
            <AppText variant="title" color={Colors.textPrimary} style={styles.academicTitle}>
              {programName || 'Assigned Program'}
            </AppText>
            <View style={styles.pillRow}>
              {semesterLabel ? (
                <View style={styles.infoPill}>
                  <Calendar size={14} color={Colors.primary} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textPrimary} style={styles.infoPillText}>
                    {semesterLabel}
                  </AppText>
                </View>
              ) : null}
              {divisionName ? (
                <View style={styles.infoPill}>
                  <BookOpen size={14} color={Colors.primary} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textPrimary} style={styles.infoPillText}>
                    Division {divisionName}
                  </AppText>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <View>
            <AppText variant="label" color={Colors.textPrimary} style={styles.academicTitle}>
              Academic placement not assigned yet
            </AppText>
            <AppText variant="helper" color={Colors.textSecondary}>
              Your program, semester, and division will appear here once assigned by your college staff.
            </AppText>
          </View>
        )}
      </View>

      {/* Today's Classes Summary Row */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onNavigateTab('TODAY')}
        style={styles.summaryRow}
      >
        <View style={styles.summaryLeft}>
          <View style={styles.summaryIconBox}>
            <Calendar size={18} color={Colors.primary} strokeWidth={2} />
          </View>
          <View>
            <AppText variant="caption" color={Colors.textSecondary}>
              Today's Classes
            </AppText>
            <AppText variant="title">
              {todayClasses.length} Scheduled
            </AppText>
          </View>
        </View>
        <AppText variant="label" color={Colors.primary} numberOfLines={1} style={styles.viewTimetableText}>
          View timetable
        </AppText>
      </TouchableOpacity>

      {/* Current Class */}
      <AppText variant="label" color={Colors.textSecondary} style={styles.sectionLabel}>
        Current Class
      </AppText>
      {currentClass ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onSelectSlot && onSelectSlot(currentClass)}
          style={styles.currentCard}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.liveBadge}>
              <AppText variant="caption" color={Colors.success} style={styles.liveBadgeText}>
                Live Now
              </AppText>
            </View>
            <AppText variant="caption" color={Colors.textSecondary}>
              {currentClass.start_time} – {currentClass.end_time}
            </AppText>
          </View>
          <AppText variant="title" style={styles.classTitle}>
            {getSlotTitle(currentClass)}
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary}>
            {[currentClass.teacher_name, getSlotRoom(currentClass)]
              .filter(Boolean)
              .join(' • ') || 'Faculty & room details unavailable'}
          </AppText>
          <View style={styles.cardBottomRow}>
            <View style={styles.typeBadge}>
              <AppText variant="caption" color={Colors.primary} style={styles.typeBadgeText}>
                {currentClass.session_type || 'Class'}
              </AppText>
            </View>
            <View style={styles.detailsLink}>
              <AppText variant="caption" color={Colors.primary} style={styles.detailsText}>
                Details
              </AppText>
              <ChevronRight size={14} color={Colors.primary} strokeWidth={2} />
            </View>
          </View>
        </TouchableOpacity>
      ) : (
        <AppCard style={styles.emptyCard}>
          <AppText variant="helper" color={Colors.textSecondary}>
            No class is currently in session.
          </AppText>
        </AppCard>
      )}

      {/* Next Upcoming Class */}
      <AppText variant="label" color={Colors.textSecondary} style={styles.sectionLabel}>
        Next Upcoming
      </AppText>
      {upcomingClass ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onSelectSlot && onSelectSlot(upcomingClass)}
          style={styles.upcomingCard}
        >
          <View style={styles.upcomingBody}>
            <View style={styles.upcomingTopRow}>
              <View style={styles.upNextBadge}>
                <AppText variant="caption" color={Colors.primary} style={styles.upNextText}>
                  Up Next
                </AppText>
              </View>
              <AppText variant="caption" color={Colors.textSecondary}>
                {upcomingClass.start_time} – {upcomingClass.end_time}
              </AppText>
            </View>
            <AppText variant="title" style={styles.classTitle}>
              {getSlotTitle(upcomingClass)}
            </AppText>
            <AppText variant="helper" color={Colors.textSecondary}>
              {[upcomingClass.teacher_name, getSlotRoom(upcomingClass)]
                .filter(Boolean)
                .join(' • ')}
            </AppText>
          </View>
          <ChevronRight size={18} color={Colors.textMuted} strokeWidth={2} />
        </TouchableOpacity>
      ) : (
        <AppCard style={styles.emptyCard}>
          <AppText variant="helper" color={Colors.textSecondary}>
            No more classes scheduled for today.
          </AppText>
        </AppCard>
      )}

      {/* Quick Access */}
      <AppText variant="label" color={Colors.textSecondary} style={styles.sectionLabel}>
        Quick Access
      </AppText>
      <View style={styles.quickGrid}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateTab('TODAY')}
          style={styles.quickTile}
        >
          <View style={styles.quickIcon}>
            <Clock size={20} color={Colors.primary} strokeWidth={2} />
          </View>
          <AppText variant="caption" color={Colors.textPrimary} style={styles.quickLabel}>
            Today's{'\n'}Timetable
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateTab('WEEKLY')}
          style={styles.quickTile}
        >
          <View style={styles.quickIcon}>
            <Calendar size={20} color={Colors.primary} strokeWidth={2} />
          </View>
          <AppText variant="caption" color={Colors.textPrimary} style={styles.quickLabel}>
            Weekly{'\n'}Timetable
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onNavigateTab('EXAMS')}
          style={styles.quickTile}
        >
          <View style={styles.quickIcon}>
            <FileText size={20} color={Colors.primary} strokeWidth={2} />
          </View>
          <AppText variant="caption" color={Colors.textPrimary} style={styles.quickLabel}>
            Exams &{'\n'}Results
          </AppText>
        </TouchableOpacity>
      </View>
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
  stateTitle: { marginBottom: Spacing.xs },
  stateBody: { textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { minWidth: 140 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  avatarText: { fontWeight: '700' },
  headerMeta: { flex: 1 },
  iconBtn: {
    width: Sizes.touchTarget,
    height: Sizes.touchTarget,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  academicCard: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: '#DDE2FA',
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  academicLabel: { marginBottom: Spacing.xs },
  academicTitle: { marginBottom: Spacing.sm },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.sm,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  infoPillText: { fontWeight: '600' },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  summaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
    marginRight: Spacing.sm,
  },
  viewTimetableText: {
    flexShrink: 0,
  },
  summaryIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: { marginBottom: Spacing.sm },
  currentCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.primary,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  liveBadge: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  liveBadgeText: { fontWeight: '700' },
  classTitle: { marginBottom: 4 },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  typeBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  typeBadgeText: { fontWeight: '600' },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  detailsText: { fontWeight: '600' },
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  upcomingBody: { flex: 1 },
  upcomingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  upNextBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  upNextText: { fontWeight: '600' },
  emptyCard: { marginBottom: Spacing.xl, paddingVertical: Spacing.lg },
  quickGrid: { flexDirection: 'row', gap: Spacing.md },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  quickLabel: { textAlign: 'center', fontWeight: '600' },
});
