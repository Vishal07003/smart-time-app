import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS } from '../utils/constants';
import { AlertTriangle, CheckCircle2, Inbox, Info } from 'lucide-react-native';
import { BackButton } from './BackButton';

// ==========================================
// 1. SCREEN CONTAINER
// ==========================================
interface ScreenContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  style,
  className,
}) => {
  return (
    <View
      className={`flex-1 bg-background ${className || ''}`}
      style={[styles.screenContainer, style]}
    >
      {children}
    </View>
  );
};

// ==========================================
// 2. BUTTONS
// ==========================================
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  className,
}) => {
  const getButtonStyle = () => {
    switch (variant) {
      case 'secondary':
        return styles.secondaryBtn;
      case 'danger':
        return styles.dangerBtn;
      case 'outline':
        return styles.outlineBtn;
      default:
        return styles.primaryBtn;
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'outline':
        return styles.outlineText;
      case 'secondary':
        return styles.secondaryText;
      default:
        return styles.btnText;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[styles.baseBtn, getButtonStyle(), (disabled || loading) && styles.disabledBtn, style]}
      className={`flex-row items-center justify-center rounded-xl py-3.5 px-5 ${className || ''}`}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? COLORS.primary : '#FFF'} />
      ) : (
        <Text style={[styles.baseText, getTextStyle()]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

// ==========================================
// 3. CARD
// ==========================================
interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, style, className }) => {
  return (
    <View
      className={`bg-white rounded-2xl p-4 border border-border ${className || ''}`}
      style={[styles.card, style]}
    >
      {children}
    </View>
  );
};

// ==========================================
// 4. BADGE
// ==========================================
interface BadgeProps {
  label: string;
  type?: 'THEORY' | 'PRACTICAL' | 'TUTORIAL' | 'RESCHEDULED' | 'DEFAULT' | 'SUCCESS' | 'WARNING';
}

export const Badge: React.FC<BadgeProps> = ({ label, type = 'DEFAULT' }) => {
  let bg = '#F1F5F9';
  let color = COLORS.textSecondary;

  if (type === 'THEORY') {
    bg = COLORS.theoryBadgeBg;
    color = COLORS.theoryBadgeText;
  } else if (type === 'PRACTICAL') {
    bg = COLORS.practicalBadgeBg;
    color = COLORS.practicalBadgeText;
  } else if (type === 'TUTORIAL') {
    bg = COLORS.tutorialBadgeBg;
    color = COLORS.tutorialBadgeText;
  } else if (type === 'RESCHEDULED') {
    bg = COLORS.rescheduledBadgeBg;
    color = COLORS.rescheduledBadgeText;
  } else if (type === 'SUCCESS') {
    bg = '#ECFDF5';
    color = '#047857';
  } else if (type === 'WARNING') {
    bg = '#FFFBEB';
    color = '#B45309';
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
};

// ==========================================
// 5. INPUT FIELD
// ==========================================
interface InputFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  helper?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  error,
  helper,
  style,
  ...props
}) => {
  return (
    <View style={styles.inputGroup}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <TextInput
        style={[styles.input, Boolean(error) && styles.inputError, style]}
        placeholderTextColor={COLORS.textMuted}
        {...props}
      />
      {error ? (
        <Text style={styles.inputErrorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.inputHelperText}>{helper}</Text>
      ) : null}
    </View>
  );
};

// ==========================================
// 6. SECTION HEADER
// ==========================================
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionText?: string;
  onAction?: () => void;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionText,
  onAction,
}) => {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {actionText && onAction && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
          <Text style={styles.sectionActionText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ==========================================
// 7. EMPTY STATE
// ==========================================
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  message,
  actionTitle,
  onAction,
}) => {
  return (
    <Card style={styles.emptyContainer}>
      {icon ? (
        typeof icon === 'string' ? (
          <Text style={styles.emptyIcon}>{icon}</Text>
        ) : (
          <View style={headerStyles.emptyIconWrap}>{icon}</View>
        )
      ) : (
        <View style={headerStyles.emptyIconWrap}>
          <Inbox size={24} color={COLORS.textMuted} />
        </View>
      )}
      <Text style={styles.emptyTitle}>{title}</Text>
      {message && <Text style={styles.emptyDesc}>{message}</Text>}
      {actionTitle && onAction && (
        <View style={{ marginTop: 14 }}>
          <Button title={actionTitle} onPress={onAction} variant="outline" />
        </View>
      )}
    </Card>
  );
};

// ==========================================
// 8. LOADING STATE
// ==========================================
interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading data...',
}) => {
  return (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingMessage}>{message}</Text>
    </View>
  );
};

// ==========================================
// 9. ERROR BANNER / STATE
// ==========================================
interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => {
  return (
    <Card style={styles.errorCard}>
      <AlertTriangle size={28} color={COLORS.danger} strokeWidth={2} style={{ marginBottom: 8 }} />
      <Text style={styles.errorCardTitle}>Something went wrong</Text>
      <Text style={styles.errorCardMessage}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={onRetry}
          activeOpacity={0.7}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      )}
    </Card>
  );
};

// ==========================================
// 10. MODALS: CONFIRMATION & ALERT
// ==========================================
interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={modalStyles.overlay}>
        <View style={modalStyles.container}>
          <Text style={modalStyles.title}>{title}</Text>
          <Text style={modalStyles.message}>{message}</Text>
          <View style={modalStyles.actionsRow}>
            <TouchableOpacity
              style={[modalStyles.button, modalStyles.cancelButton, { flex: 1 }]}
              onPress={onCancel}
              activeOpacity={0.7}
            >
              <Text style={modalStyles.cancelText}>{cancelText}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                modalStyles.button,
                isDestructive ? modalStyles.dangerButton : modalStyles.confirmButton,
                { flex: 1 },
              ]}
              onPress={onConfirm}
              activeOpacity={0.7}
            >
              <Text style={modalStyles.confirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface AlertModalProps {
  visible: boolean;
  title: string;
  message: string;
  buttonText?: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  visible,
  title,
  message,
  buttonText = 'OK',
  type = 'info',
  onClose,
}) => {
  if (!visible) return null;

  const IconComponent = type === 'success' ? CheckCircle2 : type === 'error' ? AlertTriangle : Info;
  const iconColor = type === 'success' ? COLORS.success : type === 'error' ? COLORS.danger : COLORS.primary;

  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={{ marginBottom: 12 }}>
          <IconComponent size={32} color={iconColor} strokeWidth={2} />
        </View>
        <Text style={modalStyles.title}>{title}</Text>
        <Text style={modalStyles.message}>{message}</Text>
        <TouchableOpacity
          style={[modalStyles.button, modalStyles.confirmButton, { width: '100%' }]}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Text style={modalStyles.confirmText}>{buttonText}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  baseBtn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dangerBtn: {
    backgroundColor: COLORS.danger,
  },
  outlineBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
  },
  disabledBtn: {
    opacity: 0.55,
  },
  baseText: {
    fontSize: 15,
    fontWeight: '700',
  },
  btnText: {
    color: '#FFFFFF',
  },
  secondaryText: {
    color: COLORS.textPrimary,
  },
  outlineText: {
    color: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FEF2F2',
  },
  inputErrorText: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
  },
  inputHelperText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  sectionActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingMessage: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 12,
    fontWeight: '500',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    alignItems: 'center',
    padding: 20,
    marginVertical: 12,
  },
  errorIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  errorCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 4,
  },
  errorCardMessage: {
    fontSize: 13,
    color: '#B91C1C',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    padding: 24,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  icon: {
    fontSize: 32,
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 12,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  cancelButton: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 15,
    textAlign: 'center',
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
  },
  dangerButton: {
    backgroundColor: '#EF4444',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
    textAlign: 'center',
  },
});

const headerStyles = StyleSheet.create({
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 54,
  },
  appHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  appHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  appHeaderRight: {
    marginLeft: 12,
  },
  emptyIconWrap: {
    marginBottom: 8,
  },
});

// ==========================================
// 12. BACK BUTTON & APP HEADER
// ==========================================
export { BackButton } from './BackButton';

interface AppHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  showBack = false,
  onBack,
  rightAction,
}) => (
  <View style={headerStyles.appHeader}>
    <View style={headerStyles.appHeaderLeft}>
      {showBack && onBack ? <BackButton onPress={onBack} /> : null}
      <Text style={headerStyles.appHeaderTitle} numberOfLines={1}>
        {title}
      </Text>
    </View>
    {rightAction ? <View style={headerStyles.appHeaderRight}>{rightAction}</View> : null}
  </View>
);
