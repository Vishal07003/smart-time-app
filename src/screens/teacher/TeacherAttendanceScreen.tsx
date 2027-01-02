import { CheckCircle2, Search } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppButton, AppCard, AppText } from '../../components/DesignSystem';
import { TimetableListSkeleton } from '../../components/Skeleton';
import { showError, showSuccess } from '../../components/Toast';
import {
  AttendanceStatus,
  SlotStudentsResponse,
  teacherAttendanceService,
} from '../../services/teacherAttendanceService';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';

interface TeacherAttendanceScreenProps {
  slotId: string;
  date?: string;
  onBack: () => void;
}

export const TeacherAttendanceScreen: React.FC<TeacherAttendanceScreenProps> = ({
  slotId,
  date,
  onBack,
}) => {
  const [data, setData] = useState<SlotStudentsResponse | null>(null);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'ABSENT'>('ALL');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRoster = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await teacherAttendanceService.getSlotStudents(slotId, date);
      setData(res);
      const initial: Record<string, AttendanceStatus> = {};
      res.students.forEach(s => {
        initial[s.id] = 'PRESENT';
      });
      setMarks(initial);
    } catch (err: any) {
      setError(err?.message || 'Unable to load enrolled students.');
    } finally {
      setLoading(false);
    }
  }, [slotId, date]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const students = data?.students || [];
  const alreadySubmitted = Boolean(data?.already_submitted);

  const presentCount = students.filter(s => marks[s.id] === 'PRESENT').length;
  const absentCount = students.filter(s => marks[s.id] === 'ABSENT').length;

  const filteredStudents = students.filter(s => {
    if (filter === 'ABSENT' && marks[s.id] !== 'ABSENT') return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.roll_number.toLowerCase().includes(q) ||
      s.student_code.toLowerCase().includes(q)
    );
  });

  const toggleStudent = (id: string) => {
    if (alreadySubmitted || submitting) return;
    setMarks(prev => ({
      ...prev,
      [id]: prev[id] === 'PRESENT' ? 'ABSENT' : 'PRESENT',
    }));
  };

  const handleMarkAllPresent = () => {
    if (alreadySubmitted || submitting) return;
    const next: Record<string, AttendanceStatus> = {};
    students.forEach(s => {
      next[s.id] = 'PRESENT';
    });
    setMarks(next);
  };

  const performSubmit = async () => {
    if (!data || alreadySubmitted || submitting) return;
    try {
      setSubmitting(true);
      await teacherAttendanceService.submitAttendance({
        timetable_slot: slotId,
        date: data.date,
        records: students.map(s => ({
          student: s.id,
          status: marks[s.id] || 'PRESENT',
        })),
      });
      showSuccess('Attendance submitted successfully.');
      setData(prev => (prev ? { ...prev, already_submitted: true } : prev));
    } catch (err: any) {
      showError(err?.message || 'Could not submit attendance.', 'Submission Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSubmit = () => {
    if (alreadySubmitted || submitting || students.length === 0) return;
    Alert.alert(
      'Submit Attendance',
      `Submit attendance for ${data?.slot.subject_name || 'this class'}?\n\nPresent: ${presentCount}\nAbsent: ${absentCount}\n\nSubmitted attendance cannot be edited.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit', onPress: performSubmit },
      ]
    );
  };

  if (loading) {
    return <TimetableListSkeleton />;
  }

  if (error || !data) {
    return (
      <View style={styles.center}>
        <AppCard style={styles.stateCard}>
          <AppText variant="title" style={styles.stateTitle}>
            Unable to load class roster
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            {error || 'No slot data available.'}
          </AppText>
          <AppButton label="Retry" onPress={loadRoster} style={styles.retryBtn} />
        </AppCard>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <View style={styles.headerMeta}>
          <AppText variant="title" numberOfLines={1}>
            {data.slot.subject_name || 'Class Attendance'}
          </AppText>
          <AppText variant="caption" color={Colors.textSecondary} numberOfLines={1}>
            Div {data.slot.division_name} • {data.slot.start_time.slice(0, 5)}–{data.slot.end_time.slice(0, 5)} • {data.date}
          </AppText>
        </View>
        <View style={styles.countPill}>
          <AppText variant="caption" color={Colors.primary} style={styles.countText}>
            {presentCount}/{students.length}
          </AppText>
        </View>
      </View>

      {alreadySubmitted ? (
        <View style={styles.submittedBanner}>
          <CheckCircle2 size={18} color={Colors.success} strokeWidth={2} />
          <AppText variant="helper" color={Colors.success} style={styles.submittedText}>
            Attendance already submitted (read-only).
          </AppText>
        </View>
      ) : null}

      {/* Search & Controls */}
      <View style={styles.controls}>
        <View style={styles.searchWrap}>
          <Search size={16} color={Colors.textMuted} strokeWidth={2} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name or roll..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filterBar}>
          <View style={styles.filterPills}>
            <TouchableOpacity
              onPress={() => setFilter('ALL')}
              style={[styles.filterPill, filter === 'ALL' && styles.filterPillActive]}
            >
              <AppText
                variant="caption"
                color={filter === 'ALL' ? Colors.surface : Colors.textSecondary}
                style={styles.filterLabel}
              >
                All ({students.length})
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setFilter('ABSENT')}
              style={[styles.filterPill, filter === 'ABSENT' && styles.filterPillActive]}
            >
              <AppText
                variant="caption"
                color={filter === 'ABSENT' ? Colors.surface : Colors.textSecondary}
                style={styles.filterLabel}
              >
                Absent ({absentCount})
              </AppText>
            </TouchableOpacity>
          </View>
          {!alreadySubmitted ? (
            <TouchableOpacity onPress={handleMarkAllPresent}>
              <AppText variant="caption" color={Colors.primary} style={styles.markAllText}>
                Mark All Present
              </AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Student Roster */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredStudents.length === 0 ? (
          <AppCard style={styles.emptyCard}>
            <AppText variant="helper" color={Colors.textSecondary}>
              No students match the current filter.
            </AppText>
          </AppCard>
        ) : (
          filteredStudents.map(student => {
            const isPresent = marks[student.id] === 'PRESENT';
            return (
              <TouchableOpacity
                key={student.id}
                activeOpacity={0.75}
                disabled={alreadySubmitted}
                onPress={() => toggleStudent(student.id)}
                style={styles.studentRow}
              >
                <View style={styles.studentInfo}>
                  <AppText variant="caption" color={Colors.textMuted} style={styles.rollText}>
                    {student.roll_number || student.student_code}
                  </AppText>
                  <AppText variant="label" color={Colors.textPrimary} numberOfLines={1} style={styles.studentName}>
                    {student.full_name}
                  </AppText>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    isPresent ? styles.statusPresent : styles.statusAbsent,
                  ]}
                >
                  <AppText
                    variant="caption"
                    color={isPresent ? Colors.success : Colors.error}
                    style={styles.statusText}
                  >
                    {isPresent ? 'Present' : 'Absent'}
                  </AppText>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Sticky Footer */}
      {!alreadySubmitted && students.length > 0 ? (
        <View style={styles.footer}>
          <View>
            <AppText variant="label" color={Colors.textPrimary}>
              {presentCount} Present • {absentCount} Absent
            </AppText>
            <AppText variant="caption" color={Colors.textMuted}>
              Tap a student to toggle
            </AppText>
          </View>
          <AppButton
            label="Submit"
            onPress={handleConfirmSubmit}
            loading={submitting}
            style={styles.submitBtn}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
    gap: Spacing.md,
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerMeta: { flex: 1 },
  countPill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  countText: { fontWeight: '700' },
  submittedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.screenHorizontal,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.successSoft,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  submittedText: { fontWeight: '600' },
  controls: {
    paddingHorizontal: Spacing.screenHorizontal,
    marginBottom: Spacing.sm,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    height: 44,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  filterPills: { flexDirection: 'row', gap: Spacing.sm },
  filterPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterLabel: { fontWeight: '600' },
  markAllText: { fontWeight: '700' },
  listContent: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingBottom: Spacing.xxxl,
  },
  emptyCard: { alignItems: 'center', paddingVertical: Spacing.xl },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.sm,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
    marginRight: Spacing.sm,
  },
  rollText: { width: 52, fontWeight: '600' },
  studentName: { flex: 1 },
  statusPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.sm,
    minWidth: 72,
    alignItems: 'center',
  },
  statusPresent: { backgroundColor: Colors.successSoft },
  statusAbsent: { backgroundColor: Colors.errorSoft },
  statusText: { fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenHorizontal,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  submitBtn: { minWidth: 120 },
});
