import { MapPin, UserRound } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../theme/tokens';
import { TimetableSlotInfo } from '../types';
import { COLORS } from '../utils/constants';
import { Badge, Card } from './UIComponents';

interface SlotCardProps {
  slot: TimetableSlotInfo;
  isCurrent?: boolean;
  onPress?: () => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({
  slot,
  isCurrent = false,
  onPress,
}) => {
  const isRescheduled = slot.status === 'RESCHEDULED';
  const location = slot.classroom?.name || slot.laboratory?.name || 'TBA';
  const type = (slot.session_type || 'THEORY').toUpperCase() as any;

  const content = (
    <Card style={[styles.card, isCurrent && styles.activeCard]}>
      {isCurrent && (
        <View style={styles.nowIndicator}>
          <View style={styles.pulseDot} />
          <Text style={styles.nowText}>HAPPENING NOW</Text>
        </View>
      )}

      <View style={styles.headerRow}>
        <View style={styles.timeBox}>
          <Text style={styles.timeText}>{slot.start_time}</Text>
          <Text style={styles.timeToText}>to</Text>
          <Text style={styles.timeText}>{slot.end_time}</Text>
        </View>

        <View style={styles.subjectBox}>
          <View style={styles.badgeRow}>
            <Badge label={type} type={type} />
            {isRescheduled && (
              <View style={{ marginLeft: 6 }}>
                <Badge label="RESCHEDULED" type="RESCHEDULED" />
              </View>
            )}
          </View>

          <Text style={styles.subjectTitle} numberOfLines={2}>
            {slot.subject?.name || 'Class / Session'}
          </Text>
          {slot.subject?.code && (
            <Text style={styles.subjectCode}>{slot.subject.code}</Text>
          )}
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.metaItem}>
          <UserRound size={14} color={Colors.textSecondary} strokeWidth={2} style={{ marginRight: 4 }} />
          <Text style={styles.metaLabel} numberOfLines={1}>
            {slot.teacher_name || 'Assigned Faculty'}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <MapPin size={14} color={Colors.textSecondary} strokeWidth={2} style={{ marginRight: 4 }} />
          <Text style={styles.metaLabel} numberOfLines={1}>
            {location}
          </Text>
        </View>
      </View>
    </Card>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primaryLight,
  },
  activeCard: {
    borderLeftColor: COLORS.success,
    borderColor: '#A7F3D0',
    backgroundColor: '#F0FDF4',
  },
  nowIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 6,
  },
  nowText: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginRight: 12,
    minWidth: 68,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  timeText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  timeToText: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginVertical: 1,
  },
  subjectBox: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  batchBadge: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 6,
  },
  batchText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  subjectTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
  },
  subjectCode: {
    color: COLORS.primaryLight,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  metaLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
});
