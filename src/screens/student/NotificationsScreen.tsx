import { Bell, CheckCheck, Clock, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { BackButton } from '../../components/BackButton';
import { AppButton, AppCard, AppText } from '../../components/DesignSystem';
import { TimetableListSkeleton } from '../../components/Skeleton';
import { showError, showSuccess } from '../../components/Toast';
import { ConfirmationModal } from '../../components/UIComponents';
import { notificationService } from '../../services/notificationService';
import { timetableService } from '../../services/timetableService';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';
import { NotificationItem } from '../../types';

interface NotificationsScreenProps {
  onBack: () => void;
  onNotificationRead?: () => void;
}

type FilterMode = 'ALL' | 'UNREAD' | 'READ';

function formatTimestamp(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  onBack,
  onNotificationRead,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      setError(null);
      const res = await timetableService.getNotifications();
      let list: NotificationItem[] = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res && Array.isArray(res.results)) {
        list = res.results;
      } else {
        const dash = await timetableService.getDashboardData();
        list = dash?.notifications?.items || [];
      }
      setNotifications(list);
    } catch (err: any) {
      setError(err?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const unsubscribe = notificationService.onNotificationReceived(() => {
      fetchNotifications();
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const handleMarkAsRead = async (item: NotificationItem) => {
    if (item.is_read || markingId) return;
    try {
      setMarkingId(item.id);
      await timetableService.markNotificationRead(item.id);
      setNotifications(prev =>
        prev.map(n =>
          n.id === item.id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
        )
      );
      if (onNotificationRead) onNotificationRead();
    } catch (err: any) {
      showError(err?.message || 'Could not mark notification as read.');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    if (unread.length === 0 || markingAll) return;
    try {
      setMarkingAll(true);
      await timetableService.markAllNotificationsRead();
      const nowIso = new Date().toISOString();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true, read_at: n.read_at || nowIso })));
      showSuccess('All notifications marked as read.');
      if (onNotificationRead) onNotificationRead();
    } catch (err: any) {
      showError(err?.message || 'Could not mark all notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleConfirmDeleteOne = async () => {
    const targetId = confirmDeleteId;
    setConfirmDeleteId(null);
    if (!targetId || deletingId) return;
    try {
      setDeletingId(targetId);
      await timetableService.deleteNotification(targetId);
      setNotifications(prev => prev.filter(n => n.id !== targetId));
      showSuccess('Notification deleted.');
      if (onNotificationRead) onNotificationRead();
    } catch (err: any) {
      showError(err?.message || 'Could not delete notification.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmClearAll = async () => {
    setConfirmClearAll(false);
    if (notifications.length === 0 || clearingAll) return;
    try {
      setClearingAll(true);
      await timetableService.clearAllNotifications();
      setNotifications([]);
      showSuccess('All notifications cleared.');
      if (onNotificationRead) onNotificationRead();
    } catch (err: any) {
      showError(err?.message || 'Could not clear notifications.');
    } finally {
      setClearingAll(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const filteredList = notifications.filter(n => {
    if (filter === 'UNREAD') return !n.is_read;
    if (filter === 'READ') return n.is_read;
    return true;
  });

  if (loading && !refreshing) {
    return <TimetableListSkeleton />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.primary}
          colors={[Colors.primary]}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <BackButton onPress={onBack} />
          <AppText variant="sectionHeading">Notifications</AppText>
          {unreadCount > 0 ? (
            <View style={styles.unreadBadge}>
              <AppText variant="caption" color={Colors.surface} style={styles.unreadBadgeText}>
                {unreadCount}
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.headerActions}>
          {unreadCount > 0 ? (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              disabled={markingAll}
              activeOpacity={0.75}
              style={styles.markAllBtn}
            >
              <CheckCheck size={16} color={Colors.primary} strokeWidth={2} />
              <AppText variant="caption" color={Colors.primary} style={styles.markAllText}>
                {markingAll ? '...' : 'Read all'}
              </AppText>
            </TouchableOpacity>
          ) : null}
          {notifications.length > 0 ? (
            <TouchableOpacity
              onPress={() => setConfirmClearAll(true)}
              disabled={clearingAll}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Delete all notifications"
              style={styles.clearAllBtn}
            >
              <Trash2 size={15} color={Colors.error} strokeWidth={2} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {(['ALL', 'UNREAD', 'READ'] as FilterMode[]).map(mode => {
          const active = filter === mode;
          const label = mode === 'ALL' ? 'All' : mode === 'UNREAD' ? `Unread (${unreadCount})` : 'Read';
          return (
            <TouchableOpacity
              key={mode}
              onPress={() => setFilter(mode)}
              activeOpacity={0.8}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <AppText
                variant="caption"
                color={active ? Colors.surface : Colors.textSecondary}
                style={active ? styles.filterTextActive : styles.filterText}
              >
                {label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Error State */}
      {error && notifications.length === 0 ? (
        <AppCard style={styles.stateCard}>
          <AppText variant="title" style={styles.stateTitle}>
            Unable to load notifications
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            {error}
          </AppText>
          <AppButton label="Retry" onPress={fetchNotifications} style={styles.retryBtn} />
        </AppCard>
      ) : filteredList.length === 0 ? (
        <AppCard style={styles.emptyCard}>
          <Bell size={28} color={Colors.textMuted} strokeWidth={1.8} style={styles.emptyIcon} />
          <AppText variant="title" style={styles.stateTitle}>
            {filter === 'UNREAD'
              ? 'No unread notifications'
              : filter === 'READ'
              ? 'No read notifications'
              : 'No notifications yet'}
          </AppText>
          <AppText variant="helper" color={Colors.textSecondary} style={styles.stateBody}>
            Timetable updates, exam notices, and published results will appear here.
          </AppText>
        </AppCard>
      ) : (
        filteredList.map(item => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.82}
            onPress={() => handleMarkAsRead(item)}
            style={[styles.card, !item.is_read && styles.cardUnread]}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.categoryBadge}>
                <AppText variant="caption" color={Colors.primary} style={styles.categoryText}>
                  {(item.notification_type || 'UPDATE').replace(/_/g, ' ')}
                </AppText>
              </View>
              <View style={styles.timeRow}>
                {!item.is_read ? <View style={styles.unreadDot} /> : null}
                <Clock size={12} color={Colors.textMuted} strokeWidth={2} />
                <AppText variant="caption" color={Colors.textMuted}>
                  {formatTimestamp(item.created_at)}
                </AppText>
              </View>
            </View>
            <AppText variant="title" style={styles.cardTitle}>
              {item.title}
            </AppText>
            <View style={styles.cardBottomRow}>
              <AppText variant="helper" color={Colors.textSecondary} style={styles.cardMessage}>
                {item.message}
              </AppText>
              <TouchableOpacity
                onPress={() => setConfirmDeleteId(item.id)}
                disabled={deletingId === item.id}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Delete notification"
                style={styles.deleteBtn}
              >
                <Trash2 size={16} color={Colors.textMuted} strokeWidth={2} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))
      )}

      <ConfirmationModal
        visible={Boolean(confirmDeleteId)}
        title="Delete Notification"
        message="Remove this notification from your list?"
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive
        onConfirm={handleConfirmDeleteOne}
        onCancel={() => setConfirmDeleteId(null)}
      />

      <ConfirmationModal
        visible={confirmClearAll}
        title="Delete All Notifications"
        message="Clear all of your notifications? This will not affect your timetables, exams, or results."
        confirmText="Delete All"
        cancelText="Cancel"
        isDestructive
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAll(false)}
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
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  unreadBadgeText: { fontWeight: '700' },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  clearAllBtn: {
    padding: Spacing.xs + 2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.errorSoft,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardMessage: { flex: 1 },
  deleteBtn: { padding: 4 },
  markAllText: { fontWeight: '600' },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  filterPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: { fontWeight: '600' },
  filterTextActive: { fontWeight: '700' },
  stateCard: { alignItems: 'center', padding: Spacing.xl },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  emptyIcon: { marginBottom: Spacing.md },
  stateTitle: { marginBottom: Spacing.xs, textAlign: 'center' },
  stateBody: { textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { minWidth: 140 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardUnread: {
    borderColor: Colors.primary,
    backgroundColor: '#FAFBFD',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  categoryBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  categoryText: { fontWeight: '600', textTransform: 'capitalize' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginRight: 2,
  },
  cardTitle: { marginBottom: 4 },
});
