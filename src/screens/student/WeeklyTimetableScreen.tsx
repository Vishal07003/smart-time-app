import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SlotCard } from '../../components/SlotCard';
import { Card } from '../../components/UIComponents';
import { timetableService } from '../../services/timetableService';
import { StudentDashboardData, TimetableSlotInfo } from '../../types';
import { COLORS } from '../../utils/constants';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const SHORT_DAYS: Record<string, string> = {
  MONDAY: 'Mon',
  TUESDAY: 'Tue',
  WEDNESDAY: 'Wed',
  THURSDAY: 'Thu',
  FRIDAY: 'Fri',
  SATURDAY: 'Sat',
};

interface WeeklyTimetableScreenProps {
  onSelectSlot?: (slot: TimetableSlotInfo) => void;
}

export const WeeklyTimetableScreen: React.FC<WeeklyTimetableScreenProps> = ({ onSelectSlot }) => {
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>('MONDAY');
  const [error, setError] = useState<string | null>(null);

  const fetchTimetable = async () => {
    try {
      setError(null);
      const data = await timetableService.getDashboardData();
      setDashboard(data);

      // Set today's day as default active tab if valid
      if (data?.today?.day && DAYS.includes(data.today.day)) {
        setSelectedDay(data.today.day);
      }
    } catch (e: any) {
      setError(e.message || 'Could not load weekly timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTimetable();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primaryLight} />
        <Text style={styles.loadingText}>Fetching weekly master timetable...</Text>
      </View>
    );
  }

  const weeklySlots = dashboard?.weekly_timetable || [];
  const daySlots = weeklySlots.filter(
    slot => slot.day.toUpperCase() === selectedDay.toUpperCase()
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Weekly Schedule</Text>
        <Text style={styles.subtitle}>Select a day to view its complete class routine</Text>
      </View>

      {/* Day Selector Pill Tabs */}
      <View style={styles.daySelectorContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayScrollContent}
        >
          {DAYS.map(day => {
            const isSelected = selectedDay === day;
            const count = weeklySlots.filter(s => s.day === day).length;
            return (
              <TouchableOpacity
                key={day}
                style={[styles.dayTab, isSelected && styles.activeDayTab]}
                onPress={() => setSelectedDay(day)}
              >
                <Text style={[styles.dayShort, isSelected && styles.activeDayShort]}>
                  {SHORT_DAYS[day]}
                </Text>
                <View style={[styles.countBadge, isSelected && styles.activeCountBadge]}>
                  <Text style={[styles.countText, isSelected && styles.activeCountText]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Selected Day Slots List */}
      <ScrollView
        contentContainerStyle={styles.slotsScroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primaryLight}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.dayBanner}>
          <Text style={styles.dayBannerText}>{selectedDay}</Text>
          <Text style={styles.slotCountText}>
            {daySlots.length} {daySlots.length === 1 ? 'Slot' : 'Slots'} scheduled
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity onPress={fetchTimetable} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {daySlots.length > 0 ? (
          daySlots.map(slot => (
            <SlotCard
              key={slot.id}
              slot={slot}
              onPress={onSelectSlot ? () => onSelectSlot(slot) : undefined}
            />
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🏖️</Text>
            <Text style={styles.emptyTitle}>No Classes on {selectedDay}</Text>
            <Text style={styles.emptySubtitle}>
              You have no scheduled academic slots or lectures on this day.
            </Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  daySelectorContainer: {
    paddingVertical: 12,
  },
  dayScrollContent: {
    paddingHorizontal: 16,
  },
  dayTab: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    minWidth: 64,
  },
  activeDayTab: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  dayShort: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  activeDayShort: {
    color: '#FFF',
  },
  countBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 4,
  },
  activeCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  countText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  activeCountText: {
    color: '#FFF',
  },
  slotsScroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  dayBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  dayBannerText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  slotCountText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    marginTop: 16,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    flex: 1,
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  retryBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
