import { Clock, Hourglass, MapPin, UserRound } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppCard, AppText } from '../../components/DesignSystem';
import { Colors, Radius, Spacing } from '../../theme/tokens';
import { TimetableSlotInfo } from '../../types';

interface TimetableSlotDetailScreenProps {
  slot: TimetableSlotInfo;
  onBack: () => void;
}

function formatDuration(start?: string, end?: string): string {
  if (!start || !end) return '—';
  const parse = (t: string) => {
    const parts = t.split(':').map(Number);
    if (parts.length < 2 || parts.some(Number.isNaN)) return null;
    return parts[0] * 60 + parts[1];
  };
  const s = parse(start);
  const e = parse(end);
  if (s === null || e === null || e <= s) return '—';
  const mins = e - s;
  if (mins % 60 === 0) {
    const hrs = mins / 60;
    return hrs === 1 ? '1 hr' : `${hrs} hrs`;
  }
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return hrs > 0 ? `${hrs} hr ${rem} min` : `${rem} min`;
}

export const TimetableSlotDetailScreen: React.FC<TimetableSlotDetailScreenProps> = ({
  slot,
  onBack,
}) => {
  const room =
    slot.laboratory?.name ||
    slot.laboratory?.lab_number ||
    slot.classroom?.name ||
    slot.classroom?.room_number ||
    'TBA';

  const duration = formatDuration(slot.start_time, slot.end_time);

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
          Class Detail
        </AppText>
      </View>

      {/* Subject Card */}
      <AppCard style={styles.subjectCard}>
        <View style={styles.subjectTopRow}>
          <AppText variant="caption" color={Colors.textSecondary} style={styles.subjectCode}>
            {slot.subject?.code || 'CLASS'}
          </AppText>
          <View style={styles.typeBadge}>
            <AppText variant="caption" color={Colors.primary} style={styles.typeBadgeText}>
              {slot.session_type || 'Class'}
            </AppText>
          </View>
        </View>
        <AppText variant="heading" style={styles.subjectName}>
          {slot.subject?.name || 'Scheduled Class'}
        </AppText>
      </AppCard>

      {/* Class Information Card */}
      <AppCard style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Clock size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Time
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {slot.start_time} – {slot.end_time}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Hourglass size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Duration
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {duration}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <MapPin size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Room / Lab
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {room}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <UserRound size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="body" color={Colors.textSecondary}>
              Teacher
            </AppText>
          </View>
          <AppText variant="body" color={Colors.textPrimary} style={styles.infoValue}>
            {slot.teacher_name || 'Faculty TBA'}
          </AppText>
        </View>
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
    marginBottom: Spacing.sm,
  },
  subjectCode: { fontWeight: '600', letterSpacing: 0.4 },
  typeBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
  },
  typeBadgeText: { fontWeight: '700' },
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
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
});
