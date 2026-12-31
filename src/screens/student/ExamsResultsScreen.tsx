import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Award, Calendar, Clock, Download, FileText } from 'lucide-react-native';
import { LoadingState } from '../../components/UIComponents';
import { ExamDetailScreen } from './ExamDetailScreen';
import { MarksheetScreen } from './MarksheetScreen';
import { timetableService } from '../../services/timetableService';
import {
  ExaminationInfo,
  ExamScheduleInfo,
  PublishedExamResult,
} from '../../types';
import { COLORS } from '../../utils/constants';

export const ExamsResultsScreen: React.FC = () => {
  const [activeSegment, setActiveSegment] = useState<'EXAMS' | 'RESULTS'>('EXAMS');
  const [exams, setExams] = useState<ExaminationInfo[]>([]);
  const [schedulesByExam, setSchedulesByExam] = useState<Record<string, ExamScheduleInfo[]>>({});
  const [results, setResults] = useState<PublishedExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingExamId, setDownloadingExamId] = useState<string | null>(null);
  const [selectedExamDetail, setSelectedExamDetail] = useState<{
    schedule: ExamScheduleInfo;
    examinationName: string;
    semesterLabel: string;
  } | null>(null);
  const [selectedMarksheet, setSelectedMarksheet] = useState<PublishedExamResult | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [examList, resultList] = await Promise.all([
        timetableService.getExaminations(),
        timetableService.getPublishedResults(),
      ]);
      setExams(examList);
      setResults(resultList);

      const schedEntries = await Promise.all(
        examList.map(async ex => {
          try {
            const list = await timetableService.getExamSchedules(ex.id);
            return [ex.id, list] as const;
          } catch {
            return [ex.id, []] as const;
          }
        })
      );
      setSchedulesByExam(Object.fromEntries(schedEntries));
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to load examinations and results.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDownloadPdf = async (examinationId: string) => {
    setDownloadingExamId(examinationId);
    try {
      const res = await timetableService.downloadMarksheetPdf(examinationId);
      const sizeKb = Math.max(1, Math.round(res.sizeBytes / 1024));
      if (res.filePath) {
        Alert.alert(
          'Marksheet Downloaded',
          `${res.filename} (${sizeKb} KB) saved securely.`,
          [
            {
              text: 'Open PDF',
              onPress: () => {
                try {
                  const ReactNativeBlobUtil = require('react-native-blob-util').default;
                  ReactNativeBlobUtil?.android?.actionViewIntent?.(res.filePath, 'application/pdf');
                } catch {
                  Alert.alert('Open Error', 'No PDF viewer available on this device.');
                }
              },
            },
            { text: 'OK', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert('Marksheet Downloaded', `${res.filename} (${sizeKb} KB) downloaded securely.`);
      }
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Unable to download marksheet PDF.');
    } finally {
      setDownloadingExamId(null);
    }
  };

  if (loading) {
    return <LoadingState message="Loading academic records..." />;
  }

  if (selectedExamDetail) {
    return (
      <ExamDetailScreen
        schedule={selectedExamDetail.schedule}
        examinationName={selectedExamDetail.examinationName}
        semesterLabel={selectedExamDetail.semesterLabel}
        onBack={() => setSelectedExamDetail(null)}
      />
    );
  }

  if (selectedMarksheet) {
    return (
      <MarksheetScreen
        result={selectedMarksheet}
        onBack={() => setSelectedMarksheet(null)}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeSegment === 'EXAMS' && styles.segmentBtnActive]}
          onPress={() => setActiveSegment('EXAMS')}>
          <Calendar size={16} color={activeSegment === 'EXAMS' ? '#fff' : COLORS.textSecondary} />
          <Text style={[styles.segmentText, activeSegment === 'EXAMS' && styles.segmentTextActive]}>
            Exam Timetable
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, activeSegment === 'RESULTS' && styles.segmentBtnActive]}
          onPress={() => setActiveSegment('RESULTS')}>
          <Award size={16} color={activeSegment === 'RESULTS' ? '#fff' : COLORS.textSecondary} />
          <Text style={[styles.segmentText, activeSegment === 'RESULTS' && styles.segmentTextActive]}>
            Results & Marksheets
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }>
        {activeSegment === 'EXAMS' ? (
          exams.length === 0 ? (
            <View style={styles.emptyCard}>
              <Calendar size={28} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Published Examinations</Text>
              <Text style={styles.mutedText}>Examination schedules will appear here once published.</Text>
            </View>
          ) : (
            exams.map(exam => (
              <View key={exam.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{exam.name}</Text>
                  <Text style={styles.badge}>{exam.exam_type}</Text>
                </View>
                <Text style={styles.mutedText}>
                  Sem {exam.semester_number} • {exam.academic_year} ({exam.start_date} to {exam.end_date})
                </Text>
                {(schedulesByExam[exam.id] || []).map(sc => (
                  <TouchableOpacity
                    key={sc.id}
                    activeOpacity={0.75}
                    onPress={() =>
                      setSelectedExamDetail({
                        schedule: sc,
                        examinationName: exam.name,
                        semesterLabel: `Sem ${exam.semester_number}`,
                      })
                    }
                    style={styles.scheduleRow}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.subjectText}>
                        {sc.subject_code} — {sc.subject_name}
                      </Text>
                      <Text style={styles.metaText}>
                        {sc.exam_date} • {sc.classroom_name || sc.laboratory_name || 'Room TBA'}
                      </Text>
                    </View>
                    <View style={styles.timePill}>
                      <Clock size={12} color={COLORS.primary} />
                      <Text style={styles.timeText}>
                        {sc.start_time.slice(0, 5)}–{sc.end_time.slice(0, 5)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ))
          )
        ) : results.length === 0 ? (
          <View style={styles.emptyCard}>
            <FileText size={28} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Published Results</Text>
            <Text style={styles.mutedText}>Only teacher-published results are visible here.</Text>
          </View>
        ) : (
          results.map(res => (
            <TouchableOpacity
              key={res.examination_id}
              activeOpacity={0.8}
              onPress={() => setSelectedMarksheet(res)}
              style={styles.card}
            >
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{res.examination_name}</Text>
                  <Text style={styles.mutedText}>
                    Sem {res.semester_number} • {res.academic_year}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.badge,
                    {
                      backgroundColor: res.result_status === 'PASS' ? '#DCFCE7' : '#FEE2E2',
                      color: res.result_status === 'PASS' ? '#166534' : '#991B1B',
                    },
                  ]}>
                  {res.result_status} ({res.percentage}%)
                </Text>
              </View>

              {res.subjects.map(sub => (
                <View key={sub.mark_id} style={styles.scheduleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subjectText}>
                      {sub.subject_code} — {sub.subject_name}
                    </Text>
                    <Text style={styles.metaText}>
                      {sub.is_absent ? 'Absent' : `${sub.marks_obtained} / ${sub.max_marks}`}
                    </Text>
                  </View>
                  <Text style={styles.gradeText}>Grade {sub.grade}</Text>
                </View>
              ))}

              <TouchableOpacity
                style={styles.downloadBtn}
                disabled={downloadingExamId === res.examination_id}
                onPress={() => handleDownloadPdf(res.examination_id)}>
                {downloadingExamId === res.examination_id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Download size={16} color="#fff" />
                )}
                <Text style={styles.downloadBtnText}>
                  {downloadingExamId === res.examination_id ? 'Downloading...' : 'Download Marksheet PDF'}
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  segmentRow: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.cardHighlight },
  segmentBtnActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  segmentTextActive: { color: '#fff' },
  scrollContent: { padding: 14, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.cardBorder, gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: COLORS.theoryBadgeBg, color: COLORS.theoryBadgeText },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.cardHighlight },
  subjectText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  metaText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  timePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.theoryBadgeBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  timeText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  gradeText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  downloadBtn: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.primary, paddingVertical: 10, borderRadius: 10 },
  downloadBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  emptyCard: { backgroundColor: '#fff', borderRadius: 14, padding: 28, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: COLORS.cardBorder },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  mutedText: { fontSize: 12, color: COLORS.textMuted },
});
