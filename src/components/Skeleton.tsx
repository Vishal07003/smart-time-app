import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  DimensionValue,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Colors, Radius, Sizes, Spacing } from '../theme/tokens';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable zero-dependency Skeleton placeholder using React Native Animated API.
 * Respects reduced-motion accessibility settings and stops cleanly on unmount.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = Radius.sm,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0.45)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(0.65);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [opacity, reduceMotion]);

  return (
    <Animated.View
      accessible={false}
      style={[
        styles.block,
        { width, height, borderRadius, opacity },
        style,
      ]}
    />
  );
};

export const DashboardSkeleton: React.FC = () => (
  <View style={styles.screen}>
    {/* Header */}
    <View style={styles.rowBetween}>
      <View style={styles.row}>
        <Skeleton width={44} height={44} borderRadius={Radius.pill} />
        <View style={styles.meta}>
          <Skeleton width={150} height={18} />
          <Skeleton width={110} height={12} style={styles.mt6} />
        </View>
      </View>
      <Skeleton width={44} height={44} borderRadius={Radius.pill} />
    </View>

    {/* Academic Info Card */}
    <View style={[styles.card, styles.mt20]}>
      <Skeleton width={100} height={12} />
      <Skeleton width="70%" height={20} style={styles.mt8} />
      <View style={[styles.row, styles.mt12]}>
        <Skeleton width={96} height={26} borderRadius={Radius.sm} />
        <Skeleton width={96} height={26} borderRadius={Radius.sm} />
      </View>
    </View>

    {/* Summary Row */}
    <View style={[styles.card, styles.rowBetween, styles.mt16]}>
      <View style={styles.row}>
        <Skeleton width={40} height={40} borderRadius={Radius.md} />
        <View style={styles.meta}>
          <Skeleton width={90} height={12} />
          <Skeleton width={110} height={18} style={styles.mt6} />
        </View>
      </View>
      <Skeleton width={80} height={14} />
    </View>

    {/* Current Class Card */}
    <Skeleton width={110} height={14} style={styles.mt20} />
    <View style={[styles.card, styles.mt8]}>
      <View style={styles.rowBetween}>
        <Skeleton width={70} height={20} borderRadius={Radius.pill} />
        <Skeleton width={90} height={12} />
      </View>
      <Skeleton width="65%" height={20} style={styles.mt12} />
      <Skeleton width="80%" height={14} style={styles.mt8} />
    </View>

    {/* Quick Access Tiles */}
    <Skeleton width={96} height={14} style={styles.mt20} />
    <View style={[styles.row, styles.mt8]}>
      <Skeleton height={86} borderRadius={Radius.lg} style={styles.flex1} />
      <Skeleton height={86} borderRadius={Radius.lg} style={styles.flex1} />
      <Skeleton height={86} borderRadius={Radius.lg} style={styles.flex1} />
    </View>
  </View>
);

export const TimetableListSkeleton: React.FC = () => (
  <View style={styles.screen}>
    <View style={styles.rowBetween}>
      <View>
        <Skeleton width={180} height={24} />
        <Skeleton width={140} height={13} style={styles.mt6} />
      </View>
      <Skeleton width={76} height={26} borderRadius={Radius.pill} />
    </View>

    {[0, 1, 2, 3].map(idx => (
      <View key={idx} style={[styles.card, styles.mt16]}>
        <View style={styles.row}>
          <Skeleton width={96} height={12} />
          <Skeleton width={64} height={18} borderRadius={Radius.sm} />
        </View>
        <Skeleton width="72%" height={20} style={styles.mt12} />
        <View style={[styles.row, styles.mt12]}>
          <Skeleton width={110} height={13} />
          <Skeleton width={90} height={13} />
        </View>
      </View>
    ))}
  </View>
);

export const ExamsResultsSkeleton: React.FC = () => (
  <View style={styles.screen}>
    <Skeleton width={170} height={24} />
    <Skeleton height={44} borderRadius={Radius.pill} style={styles.mt16} />
    {[0, 1, 2].map(idx => (
      <View key={idx} style={[styles.card, styles.mt16]}>
        <Skeleton width="68%" height={18} />
        <Skeleton width="45%" height={13} style={styles.mt8} />
        <Skeleton width="85%" height={14} style={styles.mt12} />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  block: {
    backgroundColor: '#E2E8F0',
  },
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: {
    marginLeft: Spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: Spacing.sm },
  mt12: { marginTop: Spacing.md },
  mt16: { marginTop: Spacing.lg },
  mt20: { marginTop: Spacing.xl },
});
