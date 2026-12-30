import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
} from '../../components/UIComponents';
import {
  TeacherAssignmentsResponse,
  teacherTimetableService,
} from '../../services/teacherTimetableService';
import { COLORS, SPACING } from '../../utils/constants';

interface TeacherAssignmentsScreenProps {
  onBack: () => void;
}

export const TeacherAssignmentsScreen: React.FC<TeacherAssignmentsScreenProps> = ({ onBack }) => {
  const [data, setData] = useState<TeacherAssignmentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await teacherTimetableService.getAssignments();
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load academic assignments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subjects = data?.subjects || [];
  const divisions = data?.divisions || [];

  return (
    <View style={styles.container}>
      <AppHeader title="Academic Assignments" showBack onBack={onBack} />
      {loading && !refreshing ? (
        <LoadingState message="Loading assignments..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => loadData()} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
        >
          <SectionHeader title="Assigned Subjects" />
          {subjects.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={24} color={COLORS.textMuted} />}
              title="No Assigned Subjects"
              message="No subjects are currently assigned to your profile."
            />
          ) : (
            subjects.map((sub) => (
              <Card key={sub.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>
                    {sub.code} · {sub.name}
                  </Text>
                  <Badge label={sub.program} type="THEORY" />
                </View>
              </Card>
            ))
          )}

          <SectionHeader title="Assigned Divisions" />
          {divisions.length === 0 ? (
            <EmptyState title="No Assigned Divisions" message="No divisions assigned yet." />
          ) : (
            divisions.map((div) => (
              <Card key={div.id} style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>Division {div.name}</Text>
                  <Badge label={`Sem ${div.semester_number}`} type="PRACTICAL" />
                </View>
                <Text style={styles.itemMeta}>Academic Year {div.academic_year}</Text>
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
  itemCard: { marginBottom: SPACING.sm, paddingVertical: SPACING.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.sm },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  itemMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
});
