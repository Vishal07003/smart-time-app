import { CalendarDays, CheckCircle2, Clock } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppButton, AppCard, AppText } from '../../components/DesignSystem';
import { TimetableListSkeleton } from '../../components/Skeleton';
import {
  AttendanceSessionItem,
  teacherAttendanceService,
} from '../../services/teacherAttendanceService';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';

interface TeacherAttendanceHistoryScreenProps {
  onBack: () => void;
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const TeacherAttendanceHistoryScreen: React.FC<TeacherAttendanceHistoryScreenProps> = ({
  onBack,
}) => {
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      setError(null);
      const res = await teacherAttendanceService.getSessions();
      setSessions(res.sessions || []);
    } catch (err: any) {
      setError(err?.message || 'Unable to load attendance history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const onRefresh = () => {
    setRefreshing(true);
    loadSessions();
  };

  const uniqueDates = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach(s => {
      if (s.date) set.add(s.date);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [sessions]);

  const filtered = useMemo(() => {
    if (selectedDate === 'ALL') return sessions;
    return sessions.filter(s => s.date === selectedDate);
  }, [sessions, selectedDate]);

  if (loading && !refreshing) {
    return <TimetableListSkeleton />;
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
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <View style={styles.headerMeta}>
          <AppText variant="sectionHeading">Attendance History</AppText>
          <AppText variant="caption" color={Colors.textSecondary}>
            Read-only record of submitted sessions
          </AppText>
        </View>
      </View>

      {/* Date Filter Pills */}
      {uniqueDates.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateRow}
        >
          <TouchableOpacity
            onPress={() => setSelectedDate('ALL')}
            style={[styles.datePill, selectedDate === 'ALL' && styles.datePillActive]}
          >
            <AppText
              variant="caption"
              color={selectedDate === 'ALL' ? Colors.surface : Colors.textSecondary}
              style={styles.dateText}
            >
              All ({sessions.length})
            </AppText>
          </TouchableOpacity>
          {uniqueDates.map(d => {
            const active = selectedDate === d;
            return (
              <TouchableOpacity
                key={d}
                onPress={() => setSelectedDate(d)}
                style={[styles.datePill, active && styles.datePillActive]}
              >
                <AppText
                  variant="caption"
                  color={active ? Colors.surface : Colors.textSecondary}
                  style={styles.dateText}
                >
                  {d}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {error && sessions.length === 0 ? (
        <AppCard style={styles.stateCard}>
          <AppText variant="title" style={styles.stateTitle}>
            Unable to load history
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            {error}
          </AppText>
          <AppButton label="Retry" onPress={loadSessions} style={styles.retryBtn} />
        </AppCard>
      ) : filtered.length === 0 ? (
        <AppCard style={styles.emptyCard}>
          <CalendarDays size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            No submitted attendance yet
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Attendance sessions you submit will appear here as read-only records.
          </AppText>
        </AppCard>
      ) : (
        filtered.map(item => {
          const total = item.present_count + item.absent_count;
          const pct = total > 0 ? Math.round((item.present_count / total) * 100) : 0;
          return (
            <AppCard key={item.id} style={styles.sessionCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.cardMeta}>
                  <AppText variant="title" numberOfLines={1}>
                    {item.subject_name || 'Class'}
                  </AppText>
                  <AppText variant="caption" color={Colors.textSecondary}>
                    Div {item.division_name || '—'} • {item.date}
                  </AppText>
                </View>
                <View style={styles.pctBadge}>
                  <AppText variant="caption" color={Colors.primary} style={styles.pctText}>
                    {pct}%
                  </AppText>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statPillPresent}>
                  <AppText variant="caption" color={Colors.success} style={styles.statText}>
                    {item.present_count} Present
                  </AppText>
                </View>
                <View style={styles.statPillAbsent}>
                  <AppText variant="caption" color={Colors.error} style={styles.statText}>
                    {item.absent_count} Absent
                  </AppText>
                </View>
                <View style={styles.timeMeta}>
                  <Clock size={12} color={Colors.textMuted} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textMuted}>
                    {formatTime(item.submitted_at)}
                  </AppText>
                </View>
              </View>

              <View style={styles.readOnlyRow}>
                <CheckCircle2 size={14} color={Colors.success} strokeWidth={2} />
                <AppText variant="caption" color={Colors.textMuted}>
                  Submitted • Read-only
                </AppText>
              </View>
            </AppCard>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerMeta: { flex: 1 },
  dateRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  datePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  datePillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateText: { fontWeight: '600' },
  stateCard: { alignItems: 'center', padding: Spacing.xl },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  emptyIcon: { marginBottom: Spacing.md },
  stateTitle: { marginBottom: Spacing.xs, textAlign: 'center' },
  stateBody: { textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { minWidth: 140 },
  sessionCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  cardMeta: { flex: 1 },
  pctBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  pctText: { fontWeight: '700' },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  statPillPresent: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  statPillAbsent: {
    backgroundColor: Colors.errorSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  statText: { fontWeight: '700' },
  timeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  readOnlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
