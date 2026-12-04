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

interface TodayScreenProps {
  onSelectSlot?: (slot: TimetableSlotInfo) => void;
}

type FilterType = 'ALL' | 'UPCOMING' | 'COMPLETED';

export const TodayScreen: React.FC<TodayScreenProps> = ({ onSelectSlot }) => {
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [error, setError] = useState<string | null>(null);

  const fetchToday = async () => {
    try {
      setError(null);
      const data = await timetableService.getDashboardData();
      setDashboard(data);
    } catch (e: any) {
      setError(e.message || 'Could not load today schedule.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchToday();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchToday();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primaryLight} />
        <Text style={styles.loadingText}>Loading today's lectures...</Text>
      </View>
    );
  }

  const todayData = dashboard?.today;
  const allClasses = todayData?.classes || [];
  const currentSlot = todayData?.current?.[0];

  let displaySlots: TimetableSlotInfo[] = allClasses;
  if (filter === 'UPCOMING') {
    displaySlots = todayData?.upcoming || [];
  } else if (filter === 'COMPLETED') {
    displaySlots = todayData?.completed || [];
  }

  return (
    <View style={styles.container}>
      {/* Top Header Card */}
      <View style={styles.header}>
        <View>
          <Text style={styles.dayText}>{todayData?.day || 'TODAY'}</Text>
          <Text style={styles.dateText}>{todayData?.date || ''}</Text>
        </View>
        <View style={styles.timeBadge}>
          <Text style={styles.clockIcon}>🕒</Text>
          <Text style={styles.timeBadgeText}>{todayData?.current_time || '--:--'}</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'ALL' && styles.activeChip]}
          onPress={() => setFilter('ALL')}
        >
          <Text style={[styles.filterChipText, filter === 'ALL' && styles.activeChipText]}>
            All ({allClasses.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'UPCOMING' && styles.activeChip]}
          onPress={() => setFilter('UPCOMING')}
        >
          <Text style={[styles.filterChipText, filter === 'UPCOMING' && styles.activeChipText]}>
            Upcoming ({todayData?.upcoming?.length || 0})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'COMPLETED' && styles.activeChip]}
          onPress={() => setFilter('COMPLETED')}
        >
          <Text style={[styles.filterChipText, filter === 'COMPLETED' && styles.activeChipText]}>
            Completed ({todayData?.completed?.length || 0})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primaryLight}
            colors={[COLORS.primary]}
          />
        }
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity onPress={fetchToday} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {displaySlots.length > 0 ? (
          displaySlots.map(slot => (
            <SlotCard
              key={slot.id}
              slot={slot}
              isCurrent={currentSlot?.id === slot.id}
              onPress={onSelectSlot ? () => onSelectSlot(slot) : undefined}
            />
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyTitle}>No Classes in this category</Text>
            <Text style={styles.emptySubtitle}>
              You have no {filter.toLowerCase()} classes for today.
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
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayText: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  dateText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  clockIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  timeBadgeText: {
    color: COLORS.primaryLight,
    fontWeight: '700',
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: COLORS.cardBg,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  activeChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  activeChipText: {
    color: '#FFF',
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    marginTop: 20,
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
