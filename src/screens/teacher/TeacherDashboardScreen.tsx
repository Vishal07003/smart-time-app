import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, Clock, MapPin, User as UserIcon } from 'lucide-react-native';
import { DashboardSkeleton } from '../../components/Skeleton';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SectionHeader,
} from '../../components/UIComponents';
import {
  formatTeacherRoom,
  TeacherDashboardResponse,
  teacherTimetableService,
} from '../../services/teacherTimetableService';
import { useAuth } from '../../services/AuthContext';
import { COLORS, RADII, SPACING } from '../../utils/constants';

interface TeacherDashboardScreenProps {
  onOpenProfile?: () => void;
  onOpenNotifications?: () => void;
  onMarkAttendance?: (slotId: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const TeacherDashboardScreen: React.FC<TeacherDashboardScreenProps> = ({
  onOpenProfile,
  onOpenNotifications,
  onMarkAttendance,
}) => {
  const { user } = useAuth();
  const [data, setData] = useState<TeacherDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await teacherTimetableService.getDashboard();
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load teacher dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !refreshing) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={() => loadData()} />;
  }

  const teacherName = user?.first_name || user?.username || 'Teacher';
  const todayClasses = data?.today?.classes || [];
  const nextClass = data?.summary?.current_class || todayClasses[0] || null;
  const substituteClasses = data?.substitute_classes || [];
  const unreadCount = data?.notifications?.unread_count || 0;
  const notifications = (data?.notifications?.items || []).slice(0, 3);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.greeting}>{getGreeting()}, {teacherName}</Text>
          <Text style={styles.subGreeting}>
            {data?.today?.day || 'Today'}{data?.today?.date ? ` · ${data.today.date}` : ''}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={onOpenNotifications}
            activeOpacity={0.75}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={COLORS.textPrimary} />
            {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={onOpenProfile}
            activeOpacity={0.75}
            accessibilityLabel="Profile"
          >
            <UserIcon size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{data?.summary?.today_classes_count ?? todayClasses.length}</Text>
          <Text style={styles.summaryLabel}>Today</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{data?.summary?.upcoming_classes_count ?? 0}</Text>
          <Text style={styles.summaryLabel}>Upcoming</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{data?.summary?.completed_classes_count ?? 0}</Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </Card>
      </View>

      {todayClasses.length === 0 ? (
        <>
          <SectionHeader title="Today's Schedule" />
          <EmptyState
            title="No lectures today"
            message="You have no scheduled lectures for today."
          />
        </>
      ) : (
        <>
          {nextClass ? (
            <>
              <SectionHeader title="Next / Current Lecture" />
              <Card style={styles.highlightCard}>
                {onMarkAttendance && nextClass.id ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => onMarkAttendance(nextClass.id)}
                    style={{
                      marginBottom: 10,
                      backgroundColor: COLORS.primary,
                      borderRadius: RADII.md,
                      paddingVertical: 10,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                      Mark Attendance
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <View style={styles.highlightTop}>
                  <View style={styles.timeRow}>
                    <Clock size={14} color={COLORS.primary} />
                    <Text style={styles.highlightTime}>
                      {nextClass.start_time} – {nextClass.end_time}
                    </Text>
                  </View>
                  <Badge
                    label={nextClass.session_type}
                    type={nextClass.session_type === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY'}
                  />
                </View>
                <Text style={styles.highlightSubject}>
                  {nextClass.subject?.code ? `${nextClass.subject.code} · ` : ''}
                  {nextClass.subject?.name || 'Subject'}
                </Text>
                <View style={styles.metaRow}>
                  <MapPin size={13} color={COLORS.textMuted} />
                  <Text style={styles.highlightMeta}>
                    Division {nextClass.division?.name || '—'} · {formatTeacherRoom(nextClass)}
                  </Text>
                </View>
              </Card>
            </>
          ) : null}

          <SectionHeader title="Today's Lectures" />
          {todayClasses.map((slot) => (
            <Card key={slot.id} style={styles.slotCard}>
              <View style={styles.slotHeader}>
                <Text style={styles.slotTime}>
                  {slot.start_time} – {slot.end_time}
                </Text>
                <Badge
                  label={slot.session_type}
                  type={slot.session_type === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY'}
                />
              </View>
              <Text style={styles.slotSubject}>
                {slot.subject?.code ? `${slot.subject.code} · ` : ''}
                {slot.subject?.name || 'Subject'}
              </Text>
              <Text style={styles.slotMeta}>
                Division {slot.division?.name || '—'} · {formatTeacherRoom(slot)}
              </Text>
            </Card>
          ))}
        </>
      )}

      <SectionHeader title="Substitute Classes" />
      {substituteClasses.length === 0 ? (
        <EmptyState title="No Substitute Classes" message="No substitute class assignments." />
      ) : (
        substituteClasses.map((sub) => (
          <Card key={sub.id} style={styles.slotCard}>
            <View style={styles.slotHeader}>
              <Text style={styles.slotTime}>
                {sub.timetable_slot
                  ? `${sub.timetable_slot.day} · ${sub.timetable_slot.start_time} – ${sub.timetable_slot.end_time}`
                  : sub.role}
              </Text>
              <Badge
                label={sub.status}
                type={sub.status === 'CONFIRMED' ? 'SUCCESS' : 'WARNING'}
              />
            </View>
            <Text style={styles.slotSubject}>
              {sub.timetable_slot?.subject || 'Substitute Lecture'}
            </Text>
            <Text style={styles.slotMeta}>
              {sub.timetable_slot?.division ? `Division ${sub.timetable_slot.division}` : sub.role}
              {sub.timetable_slot?.room ? ` · ${sub.timetable_slot.room}` : ''}
            </Text>
          </Card>
        ))
      )}

      <SectionHeader title="Recent Notifications" />
      {notifications.length === 0 ? (
        <EmptyState title="All caught up" message="No recent timetable notifications." />
      ) : (
        notifications.map((n) => (
          <Card key={n.id} style={styles.notifCard}>
            <Text style={styles.notifTitle}>{n.title}</Text>
            <Text style={styles.notifMsg} numberOfLines={2}>{n.message}</Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  headerTextWrap: { flex: 1, marginRight: SPACING.md },
  greeting: { fontSize: 21, fontWeight: '800', color: COLORS.textPrimary },
  subGreeting: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.theoryBadgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  summaryCard: { flex: 1, alignItems: 'center', paddingVertical: SPACING.md, paddingHorizontal: SPACING.sm },
  summaryValue: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  summaryLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, marginTop: 2 },
  highlightCard: { borderLeftWidth: 3, borderLeftColor: COLORS.primary, marginBottom: SPACING.xs },
  highlightTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  highlightTime: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  highlightSubject: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  highlightMeta: { color: COLORS.textMuted, fontSize: 12 },
  slotCard: { marginBottom: SPACING.sm, paddingVertical: SPACING.md },
  slotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  slotTime: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  slotSubject: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 2 },
  slotMeta: { fontSize: 12, color: COLORS.textMuted },
  notifCard: { marginBottom: SPACING.sm, paddingVertical: SPACING.md },
  notifTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  notifMsg: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});
