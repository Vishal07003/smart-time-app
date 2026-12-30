import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar } from 'lucide-react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
} from '../../components/UIComponents';
import {
  formatTeacherRoom,
  TeacherClassSlot,
  TeacherDashboardResponse,
  teacherTimetableService,
} from '../../services/teacherTimetableService';
import { COLORS, RADII, SPACING } from '../../utils/constants';

const DAYS_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const TeacherTimetableScreen: React.FC = () => {
  const [mode, setMode] = useState<'DAILY' | 'WEEKLY'>('DAILY');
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
      setError(err?.message || 'Failed to load timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !refreshing) {
    return <LoadingState message="Loading timetable..." />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={() => loadData()} />;
  }

  const dailySlots = data?.today?.classes || [];
  const weeklySlots = data?.weekly_timetable || [];

  const renderSlotCard = (slot: TeacherClassSlot) => (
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
        {slot.subject?.code ? `${slot.subject.code} - ` : ''}
        {slot.subject?.name || 'Subject'}
      </Text>
      <Text style={styles.slotMeta}>
        Division {slot.division?.name || '—'} · {formatTeacherRoom(slot)}
      </Text>
    </Card>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
    >
      <Text style={styles.title}>Teacher Timetable</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, mode === 'DAILY' && styles.toggleActive]}
          onPress={() => setMode('DAILY')}
          activeOpacity={0.75}
        >
          <Text style={[styles.toggleText, mode === 'DAILY' && styles.toggleTextActive]}>Daily</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, mode === 'WEEKLY' && styles.toggleActive]}
          onPress={() => setMode('WEEKLY')}
          activeOpacity={0.75}
        >
          <Text style={[styles.toggleText, mode === 'WEEKLY' && styles.toggleTextActive]}>Weekly</Text>
        </TouchableOpacity>
      </View>

      {mode === 'DAILY' ? (
        dailySlots.length === 0 ? (
          <EmptyState
            icon={<Calendar size={24} color={COLORS.textMuted} />}
            title="No classes today"
            message="No classes scheduled for today."
          />
        ) : (
          dailySlots.map(renderSlotCard)
        )
      ) : (
        DAYS_ORDER.map((day) => {
          const daySlots = weeklySlots.filter((s) => (s.day || '').toUpperCase() === day);
          if (daySlots.length === 0) return null;
          return (
            <View key={day} style={styles.dayGroup}>
              <SectionHeader title={day} />
              {daySlots.map(renderSlotCard)}
            </View>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.md },
  toggleRow: { flexDirection: 'row', backgroundColor: COLORS.cardBorder, borderRadius: RADII.sm, padding: 4, marginBottom: SPACING.lg },
  toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  toggleActive: { backgroundColor: COLORS.cardBg },
  toggleText: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  toggleTextActive: { color: COLORS.primary },
  dayGroup: { marginBottom: SPACING.sm },
  slotCard: { marginBottom: 8 },
  slotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  slotTime: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  slotSubject: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 2 },
  slotMeta: { fontSize: 12, color: COLORS.textMuted },
});
