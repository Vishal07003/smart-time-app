import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
  ViewStyle,
} from 'react-native';
import { Colors, Radius, Sizes, Spacing, Typography } from '../theme/tokens';

type TextVariant = keyof typeof Typography;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return (
    <Text
      style={[Typography[variant], color ? { color } : undefined, style]}
      {...rest}
    />
  );
}

interface AppButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
}

export function AppButton({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  style,
  ...rest
}: AppButtonProps) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.button,
        isPrimary ? styles.buttonPrimary : styles.buttonSecondary,
        isDisabled ? styles.buttonDisabled : undefined,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary ? Colors.surface : Colors.primary}
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            { color: isPrimary ? Colors.surface : Colors.textPrimary },
          ]}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

interface AppTextInputProps extends TextInputProps {
  label?: string;
  error?: string;
  rightElement?: React.ReactNode;
  enablePasswordToggle?: boolean;
}

export const AppTextInput = React.forwardRef<any, AppTextInputProps>(
  ({ label, error, rightElement, enablePasswordToggle = false, secureTextEntry, style, ...rest }, ref) => {
    const [passwordHidden, setPasswordHidden] = useState(true);
    const isSecure = enablePasswordToggle ? passwordHidden : secureTextEntry;

    const passwordToggle = enablePasswordToggle ? (
      <TouchableOpacity
        onPress={() => setPasswordHidden(prev => !prev)}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={passwordHidden ? 'Show password' : 'Hide password'}
        style={styles.iconToggle}
      >
        {passwordHidden ? (
          <Eye size={Sizes.iconSize} color={Colors.textSecondary} strokeWidth={Sizes.iconStroke} />
        ) : (
          <EyeOff size={Sizes.iconSize} color={Colors.textSecondary} strokeWidth={Sizes.iconStroke} />
        )}
      </TouchableOpacity>
    ) : null;

    return (
      <View style={styles.inputGroup}>
        {label ? <AppText variant="label" style={styles.inputLabel}>{label}</AppText> : null}
        <View style={[styles.inputWrap, error ? styles.inputWrapError : undefined]}>
          <TextInput
            ref={ref}
            placeholderTextColor={Colors.textMuted}
            secureTextEntry={isSecure}
            style={[styles.input, style]}
            {...rest}
          />
          {passwordToggle ? (
            <View style={styles.rightElement}>{passwordToggle}</View>
          ) : rightElement ? (
            <View style={styles.rightElement}>{rightElement}</View>
          ) : null}
        </View>
        {error ? (
          <AppText variant="caption" color={Colors.error} style={styles.errorText}>
            {error}
          </AppText>
        ) : null}
      </View>
    );
  }
);

AppTextInput.displayName = 'AppTextInput';

interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function AppCard({ children, style }: AppCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function LoadingIndicator({ label }: { label?: string }) {
  return (
    <View style={styles.loadingWrap}>
      <ActivityIndicator size="small" color={Colors.primary} />
      {label ? (
        <AppText variant="helper" color={Colors.textSecondary} style={{ marginTop: Spacing.sm }}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

interface StepIndicatorProps {
  steps: string[];
  currentStep: number; // 1-indexed
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <View style={styles.stepperWrap} accessibilityRole="progressbar">
      <AppText variant="caption" color={Colors.primary} style={styles.stepperCounter}>
        Step {currentStep} of {steps.length}
      </AppText>
      <View style={styles.stepperRow}>
        {steps.map((stepLabel, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;
          const isLast = index === steps.length - 1;

          return (
            <React.Fragment key={stepLabel}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    isCompleted ? styles.stepCircleCompleted : undefined,
                    isActive ? styles.stepCircleActive : undefined,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNumber,
                      isCompleted || isActive ? styles.stepNumberActive : undefined,
                    ]}
                  >
                    {isCompleted ? '✓' : stepNumber}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.stepLabel,
                    isActive ? styles.stepLabelActive : undefined,
                    isCompleted ? styles.stepLabelCompleted : undefined,
                  ]}
                >
                  {stepLabel}
                </Text>
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.stepLine,
                    isCompleted ? styles.stepLineCompleted : undefined,
                  ]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: Sizes.buttonHeight,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  buttonPrimary: {
    backgroundColor: Colors.primary,
  },
  buttonSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    ...Typography.button,
  },
  inputGroup: {
    marginBottom: Spacing.lg + 2,
  },
  inputLabel: {
    marginBottom: Spacing.sm,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: Sizes.inputHeight,
    backgroundColor: Colors.surface,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
  },
  inputWrapError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  rightElement: {
    marginLeft: Spacing.sm,
  },
  iconToggle: {
    padding: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
  },
  stepperWrap: {
    marginBottom: Spacing.xl,
  },
  stepperCounter: {
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepItem: {
    alignItems: 'center',
    width: 78,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepCircleCompleted: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  stepNumberActive: {
    color: Colors.surface,
  },
  stepLabel: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  stepLabelCompleted: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.border,
    marginTop: 15,
    marginHorizontal: -10,
  },
  stepLineCompleted: {
    backgroundColor: Colors.primary,
  },
});
