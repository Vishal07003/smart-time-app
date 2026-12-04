import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge, Card } from '../../components/UIComponents';
import { RescheduledClassItem, TimetableSlotInfo } from '../../types';
import { COLORS } from '../../utils/constants';

interface TimetableSlotDetailScreenProps {
  slot: TimetableSlotInfo;
  rescheduledInfo?: RescheduledClassItem | null;
  onBack: () => void;
}

export const TimetableSlotDetailScreen: React.FC<TimetableSlotDetailScreenProps> = ({
  slot,
  rescheduledInfo,
  onBack,
}) => {
  const isRescheduled =
    slot.status === 'RESCHEDULED' || Boolean(rescheduledInfo);
  const sessionType = (slot.session_type || 'THEORY').toUpperCase() as any;

  const roomLocation = slot.classroom
    ? `${slot.classroom.building || 'Building'} - Room ${slot.classroom.room_number || slot.classroom.name}`
    : slot.laboratory
    ? `${slot.laboratory.building || 'Building'} - Lab ${slot.laboratory.lab_number || slot.laboratory.name}`
    : 'Not Assigned';

  const divisionText = slot.division?.name || 'Assigned Division';
  const batchText = slot.batch?.name ? `Batch ${slot.batch.name}` : 'Entire Division';

  return (
    <View style={styles.container}>
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Slot Details</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status & Type Bar */}
        <View style={styles.badgesRow}>
          <Badge label={sessionType} type={sessionType} />
          {isRescheduled && (
            <View style={{ marginLeft: 8 }}>
              <Badge label="RESCHEDULED" type="RESCHEDULED" />
            </View>
          )}
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>
              {slot.status || 'SCHEDULED'}
            </Text>
          </View>
        </View>

        {/* Primary Class Card */}
        <Card style={styles.mainCard}>
          <Text style={styles.subjectName}>
            {slot.subject?.name || 'Class / Session'}
          </Text>
          {slot.subject?.code && (
            <Text style={styles.subjectCode}>{slot.subject.code}</Text>
          )}

          <View style={styles.timeHighlight}>
            <Text style={styles.timeIcon}>🕒</Text>
            <View>
              <Text style={styles.dayText}>{slot.day}</Text>
              <Text style={styles.timeRange}>
                {slot.start_time} - {slot.end_time}
              </Text>
            </View>
          </View>
        </Card>

        {/* Reschedule Alert Card (if rescheduled) */}
        {isRescheduled && (
          <Card style={styles.rescheduledCard}>
            <View style={styles.rescheduledHeader}>
              <Text style={styles.rescheduledIcon}>⚠️</Text>
              <Text style={styles.rescheduledTitle}>Class Rescheduled</Text>
            </View>
            <Text style={styles.rescheduledDesc}>
              This class has been rescheduled by academic administration.
            </Text>

            {rescheduledInfo ? (
              <View style={styles.rescheduledDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>New Schedule:</Text>
                  <Text style={styles.detailValue}>
                    {rescheduledInfo.new_day} ({rescheduledInfo.new_start_time} -{' '}
                    {rescheduledInfo.new_end_time})
                  </Text>
                </View>
                {rescheduledInfo.new_room && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>New Venue:</Text>
                    <Text style={styles.detailValue}>{rescheduledInfo.new_room}</Text>
                  </View>
                )}
                {rescheduledInfo.new_teacher_name && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Substitute Faculty:</Text>
                    <Text style={styles.detailValue}>
                      {rescheduledInfo.new_teacher_name}
                    </Text>
                  </View>
                )}
                {rescheduledInfo.reason && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reason:</Text>
                    <Text style={styles.detailValue}>{rescheduledInfo.reason}</Text>
                  </View>
                )}
              </View>
            ) : (
              <Text style={styles.rescheduledDescMuted}>
                Please check the latest updates on the dashboard or notifications for the newly allocated slot.
              </Text>
            )}
          </Card>
        )}

        {/* Session Details */}
        <Text style={styles.sectionHeader}>Session Information</Text>
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Teacher / Instructor</Text>
            <Text style={styles.infoValue}>
              {slot.teacher_name || 'Assigned Faculty'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location / Venue</Text>
            <Text style={styles.infoValue}>{roomLocation}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Division</Text>
            <Text style={styles.infoValue}>{divisionText}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Practical Batch</Text>
            <Text style={styles.infoValue}>{batchText}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Session Type</Text>
            <Text style={styles.infoValue}>{slot.session_type || 'Lecture'}</Text>
          </View>

          {slot.timetable?.academic_year && (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Academic Year</Text>
                <Text style={styles.infoValue}>
                  {slot.timetable.academic_year} (v{slot.timetable.version})
                </Text>
              </View>
            </>
          )}
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    backgroundColor: COLORS.cardBg,
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backButtonText: {
    color: COLORS.primaryLight,
    fontWeight: '700',
    fontSize: 15,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  statusBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  mainCard: {
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primaryLight,
  },
  subjectName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 28,
  },
  subjectCode: {
    fontSize: 14,
    color: COLORS.primaryLight,
    fontWeight: '700',
    marginTop: 4,
  },
  timeHighlight: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  timeIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  dayText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  timeRange: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  rescheduledCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
    marginBottom: 20,
    padding: 16,
  },
  rescheduledHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  rescheduledIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  rescheduledTitle: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: '700',
  },
  rescheduledDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 12,
  },
  rescheduledDescMuted: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  rescheduledDetails: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
  },
  detailRow: {
    marginVertical: 4,
  },
  detailLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  infoCard: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    maxWidth: '55%',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
});
