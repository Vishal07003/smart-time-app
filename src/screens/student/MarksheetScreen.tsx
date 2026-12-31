import { Download } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppButton, AppCard, AppText } from '../../components/DesignSystem';
import { showError, showSuccess } from '../../components/Toast';
import { useAuth } from '../../services/AuthContext';
import { timetableService } from '../../services/timetableService';
import { Colors, Radius, Spacing } from '../../theme/tokens';
import { PublishedExamResult } from '../../types';

interface MarksheetScreenProps {
  result: PublishedExamResult;
  onBack: () => void;
}

export const MarksheetScreen: React.FC<MarksheetScreenProps> = ({
  result,
  onBack,
}) => {
  const { user, studentProfile } = useAuth();
  const [downloading, setDownloading] = useState(false);

  const studentName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : user?.username || 'Student';

  const rollNumber = studentProfile?.roll_number || '—';
  const divisionObj =
    studentProfile?.division && typeof studentProfile.division === 'object'
      ? studentProfile.division
      : null;
  const programName =
    studentProfile?.program_name || (divisionObj as any)?.program_name || '';
  const semesterLabel = studentProfile?.semester_number
    ? `Sem ${studentProfile.semester_number}`
    : '';
  const divisionName = studentProfile?.division_name || divisionObj?.name || '';
  const academicLine = [programName, semesterLabel, divisionName ? `Div ${divisionName}` : '']
    .filter(Boolean)
    .join(' • ');

  const subjects = result.subjects || [];
  const overallStatus = (result as any)?.result_status || (result as any)?.overall_status || '';
  const publishedDate = (result as any)?.published_at || (result as any)?.published_date || '';
  const totalObtained = result.total_obtained ?? (result as any)?.total_marks;
  const totalMax = result.total_max ?? (result as any)?.max_total_marks;
  const percentage = result.percentage;

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const res = await timetableService.downloadMarksheetPdf(result.examination_id);
      const sizeKb = Math.max(1, Math.round(res.sizeBytes / 1024));
      showSuccess(`${res.filename} (${sizeKb} KB) saved.`, 'Marksheet Downloaded');
      if (res.filePath) {
        try {
          const ReactNativeBlobUtil = require('react-native-blob-util').default;
          ReactNativeBlobUtil?.android?.actionViewIntent?.(res.filePath, 'application/pdf');
        } catch {
          // Viewer unavailable — file is still saved safely
        }
      }
    } catch (err: any) {
      showError(err?.message || 'Unable to download marksheet PDF.', 'Download Failed');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <AppText variant="sectionHeading" style={styles.headerTitle}>
          Marksheet
        </AppText>
      </View>

      {/* Marksheet Card */}
      <AppCard style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.examMeta}>
            <AppText variant="title" style={styles.examName}>
              {result.examination_name}
            </AppText>
            {publishedDate ? (
              <AppText variant="caption" color={Colors.textSecondary}>
                Published {publishedDate}
              </AppText>
            ) : null}
          </View>
          {overallStatus ? (
            <View style={styles.statusBadge}>
              <AppText variant="caption" color={Colors.success} style={styles.statusText}>
                {overallStatus}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.divider} />

        {/* Student Info */}
        <View style={styles.infoRow}>
          <AppText variant="caption" color={Colors.textSecondary}>
            Student Name
          </AppText>
          <AppText variant="label" color={Colors.textPrimary}>
            {studentName}
          </AppText>
        </View>
        <View style={styles.infoRow}>
          <AppText variant="caption" color={Colors.textSecondary}>
            Roll Number
          </AppText>
          <AppText variant="label" color={Colors.textPrimary}>
            {rollNumber}
          </AppText>
        </View>
        {academicLine ? (
          <View style={styles.infoRow}>
            <AppText variant="caption" color={Colors.textSecondary}>
              Program
            </AppText>
            <AppText variant="label" color={Colors.textPrimary} numberOfLines={1}>
              {academicLine}
            </AppText>
          </View>
        ) : null}

        <View style={styles.divider} />

        {/* Subject-wise Marks */}
        <View style={styles.tableHeader}>
          <AppText variant="caption" color={Colors.textSecondary} style={styles.subjectCol}>
            Subject
          </AppText>
          <AppText variant="caption" color={Colors.textSecondary}>
            Marks / Grade
          </AppText>
        </View>

        {subjects.map((sub, idx) => (
          <View key={sub.subject_code || idx} style={styles.subjectRow}>
            <View style={styles.subjectCol}>
              <AppText variant="label" color={Colors.textPrimary}>
                {sub.subject_name || sub.subject_code}
              </AppText>
              {sub.subject_code ? (
                <AppText variant="caption" color={Colors.textMuted}>
                  {sub.subject_code}
                </AppText>
              ) : null}
            </View>
            <AppText variant="label" color={Colors.textPrimary}>
              {sub.is_absent
                ? 'ABS'
                : `${sub.marks_obtained ?? '—'} / ${sub.max_marks ?? '—'}`}
              {sub.grade ? `  ${sub.grade}` : ''}
            </AppText>
          </View>
        ))}

        <View style={styles.divider} />

        {/* Summary */}
        <View style={styles.summaryRow}>
          <View>
            <AppText variant="caption" color={Colors.textSecondary}>
              Total
            </AppText>
            <AppText variant="title">
              {totalObtained ?? '—'} / {totalMax ?? '—'}
            </AppText>
          </View>
          {percentage !== undefined && percentage !== null ? (
            <View style={styles.percentBox}>
              <AppText variant="caption" color={Colors.textSecondary}>
                Percentage
              </AppText>
              <AppText variant="title" color={Colors.primary}>
                {Number(percentage).toFixed(1)}%
              </AppText>
            </View>
          ) : null}
        </View>
      </AppCard>

      <AppButton
        label={downloading ? 'Downloading PDF...' : 'PDF Marksheet'}
        onPress={handleDownloadPdf}
        loading={downloading}
        style={styles.downloadBtn}
      />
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
    marginBottom: Spacing.xl,
  },
  headerTitle: { flex: 1 },
  card: { padding: Spacing.xl, marginBottom: Spacing.xl },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  examMeta: { flex: 1 },
  examName: { marginBottom: 2 },
  statusBadge: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  statusText: { fontWeight: '700' },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: Spacing.md,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  subjectCol: { flex: 1, marginRight: Spacing.sm },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  percentBox: { alignItems: 'flex-end' },
  downloadBtn: { width: '100%' },
});
