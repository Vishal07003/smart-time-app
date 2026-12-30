import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Colors, Radius, Sizes } from '../theme/tokens';

export interface BackButtonProps {
  onPress?: () => void;
  onFallback?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Global reusable BackButton component.
 * Circular 44x44 touch target with neutral surface, subtle border, and Lucide ArrowLeft icon.
 * Uses custom `onPress` when provided, otherwise falls back to `onFallback` without crashing.
 */
export const BackButton: React.FC<BackButtonProps> = ({
  onPress,
  onFallback,
  style,
  accessibilityLabel = 'Go back',
}) => {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (onFallback) {
      onFallback();
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.75}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, style]}
    >
      <ArrowLeft
        size={Sizes.iconSize}
        color={Colors.textPrimary}
        strokeWidth={Sizes.iconStroke}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: Sizes.touchTarget,
    height: Sizes.touchTarget,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
