import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  SectionHeader,
} from '../../components/UIComponents';
import { TeacherLeaveItem, teacherTimetableService } from '../../services/teacherTimetableService';
import { COLORS, SPACING } from '../../utils/constants';

interface TeacherLeaveScreenProps {
  onBack: () => void;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const TeacherLeaveScreen: React.FC<TeacherLeaveScreenProps> = ({ onBack }) => {
  const [leaves, setLeaves] = useState<TeacherLeaveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const loadLeaves = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await teacherTimetableService.getLeaves();
      setLeaves(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load leave requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleSubmit = async () => {
    const s = startDate.trim();
    const e = endDate.trim();
    const r = reason.trim();

    if (!DATE_REGEX.test(s) || !DATE_REGEX.test(e)) {
      Alert.alert('Invalid Date', 'Please enter Start Date and End Date in YYYY-MM-DD format.');
      return;
    }
    if (e < s) {
      Alert.alert('Invalid Range', 'End Date cannot be earlier than Start Date.');
      return;
    }
    if (!r) {
      Alert.alert('Missing Reason', 'Please enter a reason for your leave request.');
      return;
    }

    try {
      setSubmitting(true);
      await teacherTimetableService.createLeave({ start_date: s, end_date: e, reason: r });
      setStartDate('');
      setEndDate('');
      setReason('');
      Alert.alert('Submitted', 'Your leave request has been submitted.');
      loadLeaves(true);
    } catch (err: any) {
      Alert.alert('Submission Failed', err?.message || 'Unable to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadgeType = (status: string) => {
    const upper = (status || '').toUpperCase();
    if (upper === 'APPROVED') return 'SUCCESS' as const;
    if (upper === 'REJECTED') return 'RESCHEDULED' as const;
    return 'WARNING' as const;
  };

  return (
    <View style={styles.container}>
      <AppHeader title="Leave Management" showBack onBack={onBack} />
      {loading && !refreshing ? (
        <LoadingState message="Loading leave requests..." />
      ) : error && leaves.length === 0 ? (
        <ErrorState message={error} onRetry={() => loadLeaves()} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadLeaves(true)} />}
        >
          <SectionHeader title="Apply for Leave" />
          <Card style={styles.formCard}>
            <InputField
              label="Start Date (YYYY-MM-DD)"
              placeholder="2026-12-20"
              value={startDate}
              onChangeText={setStartDate}
              autoCapitalize="none"
            />
            <InputField
              label="End Date (YYYY-MM-DD)"
              placeholder="2026-12-21"
              value={endDate}
              onChangeText={setEndDate}
              autoCapitalize="none"
            />
            <InputField
              label="Reason"
              placeholder="Enter leave reason"
              value={reason}
              onChangeText={setReason}
              multiline
            />
            <Button title="Submit Leave Request" onPress={handleSubmit} loading={submitting} />
          </Card>

          <SectionHeader title="Leave History" />
          {leaves.length === 0 ? (
            <EmptyState
              icon={<Calendar size={24} color={COLORS.textMuted} />}
              title="No Leave Requests"
              message="You have not submitted any leave requests yet."
            />
          ) : (
            leaves.map((item) => (
              <Card key={item.id} style={styles.leaveCard}>
                <View style={styles.leaveHeader}>
                  <Text style={styles.leaveDates}>
                    {item.start_date} – {item.end_date}
                  </Text>
                  <Badge label={item.status} type={getStatusBadgeType(item.status)} />
                </View>
                <Text style={styles.leaveReason}>{item.reason}</Text>
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: 32 },
  formCard: { marginBottom: SPACING.md },
  leaveCard: { marginBottom: SPACING.sm, paddingVertical: SPACING.md },
  leaveHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  leaveDates: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  leaveReason: { fontSize: 13, color: COLORS.textSecondary },
});
