import { GraduationCap } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Colors, Radius, Sizes, Spacing } from '../theme/tokens';
import { AppText } from './DesignSystem';

interface AuthHeaderProps {
  activeTab: 'LOGIN' | 'REGISTER';
  onSelectLogin: () => void;
  onSelectRegister: () => void;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({
  activeTab,
  onSelectLogin,
  onSelectRegister,
}) => {
  return (
    <View style={styles.wrap}>
      {/* Brand Header Card */}
      <View style={styles.brandCard}>
        <View style={styles.brandLeft}>
          <View style={styles.iconBox}>
            <GraduationCap size={24} color={Colors.primary} strokeWidth={2} />
          </View>
          <View>
            <AppText variant="title" style={styles.brandTitle}>
              SMART-TIME AI
            </AppText>
            <AppText variant="caption" color={Colors.textSecondary}>
              Student Academic Portal
            </AppText>
          </View>
        </View>
        <View style={styles.roleBadge}>
          <AppText variant="caption" color={Colors.primary} style={styles.roleBadgeText}>
            Student
          </AppText>
        </View>
      </View>

      {/* Segmented Login / Register Tabs */}
      <View style={styles.segmentedTrack}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onSelectLogin}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'LOGIN' }}
          style={[styles.segmentTab, activeTab === 'LOGIN' && styles.segmentTabActive]}
        >
          <AppText
            variant="label"
            color={activeTab === 'LOGIN' ? Colors.textPrimary : Colors.textSecondary}
            style={activeTab === 'LOGIN' ? styles.segmentTextActive : undefined}
          >
            Login
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onSelectRegister}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'REGISTER' }}
          style={[styles.segmentTab, activeTab === 'REGISTER' && styles.segmentTabActive]}
        >
          <AppText
            variant="label"
            color={activeTab === 'REGISTER' ? Colors.textPrimary : Colors.textSecondary}
            style={activeTab === 'REGISTER' ? styles.segmentTextActive : undefined}
          >
            Register
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing.xl,
  },
  brandCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  roleBadge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  roleBadgeText: {
    fontWeight: '600',
  },
  segmentedTrack: {
    flexDirection: 'row',
    backgroundColor: '#EEF2F6',
    borderRadius: Radius.pill,
    padding: 4,
  },
  segmentTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  segmentTabActive: {
    backgroundColor: Colors.surface,
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentTextActive: {
    fontWeight: '700',
  },
});
