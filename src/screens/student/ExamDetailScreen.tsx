import {
  Armchair,
  CalendarDays,
  Clock,
  MapPin,
} from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppCard, AppText } from '../../components/DesignSystem';
import { Colors, Radius, Spacing } from '../../theme/tokens';
import { ExamScheduleInfo } from '../../types';

interface ExamDetailScreenProps {
  schedule: ExamScheduleInfo;
  examinationName?: string;
  semesterLabel?: string;
  onBack: () => void;
}

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({
  schedule,
  examinationName,
  semesterLabel,
  onBack,
}) => {
  const seatNumber = (schedule as any)?.seat_number || '';
  const venue =
    (schedule as any)?.venue ||
    (schedule as any)?.room_name ||
    (schedule as any)?.classroom_name ||
    (schedule as any)?.laboratory_name ||
    'TBA';

  const headerMeta = [semesterLabel, examinationName].filter(Boolean).join(' • ');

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
          Exam Detail
        </AppText>
      </View>

      {/* Examination Information Card */}
      <AppCard style={styles.subjectCard}>
        <View style={styles.subjectTopRow}>
          <AppText variant="caption" color={Colors.textSecondary} style={styles.metaText} numberOfLines={1}>
            {headerMeta || 'Examination Schedule'}
          </AppText>
          {schedule.subject_code ? (
            <View style={styles.codeBadge}>
              <AppText variant="caption" color={Colors.primary} style={styles.codeText}>
                {schedule.subject_code}
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText variant="heading" style={styles.subjectName}>
          {schedule.subject_name || schedule.subject_code || 'Scheduled Examination'}
        </AppText>
      </AppCard>

      {/* Details Card */}
      <AppCard style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <CalendarDays size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Exam Date
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {schedule.exam_date || 'TBA'}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Clock size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Start & End Time
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {schedule.start_time && schedule.end_time
              ? `${schedule.start_time} – ${schedule.end_time}`
              : 'TBA'}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <MapPin size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Venue
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {venue}
          </AppText>
        </View>

        {seatNumber ? (
          <>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Armchair size={18} color={Colors.textSecondary} strokeWidth={2} />
                <AppText variant="body" color={Colors.textSecondary}>
                  Seat Number
                </AppText>
              </View>
              <View style={styles.seatBadge}>
                <AppText variant="caption" color={Colors.primary} style={styles.seatText}>
                  {seatNumber}
                </AppText>
              </View>
            </View>
          </>
        ) : null}
      </AppCard>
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
  subjectCard: {
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  subjectTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  metaText: { flex: 1 },
  codeBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
  },
  codeText: { fontWeight: '700' },
  subjectName: { lineHeight: 34 },
  infoCard: { padding: Spacing.lg },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoValue: { fontWeight: '600', textAlign: 'right', flexShrink: 1 },
  seatBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
  },
  seatText: { fontWeight: '700' },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
});
