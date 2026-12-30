import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radius, Spacing, Typography } from '../theme/tokens';
import { AppText } from './DesignSystem';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastPayload {
  id: number;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

type ToastListener = (payload: ToastPayload | null) => void;

const listeners = new Set<ToastListener>();
let lastKey = '';
let lastShownAt = 0;
let counter = 0;

function emitToast(type: ToastType, message: string, title?: string, duration = 3200) {
  const cleanMessage = (message || '').trim();
  if (!cleanMessage) return;

  const key = `${type}:${cleanMessage}`;
  const now = Date.now();
  // Prevent duplicate identical toasts within 2 seconds
  if (key === lastKey && now - lastShownAt < 2000) {
    return;
  }
  lastKey = key;
  lastShownAt = now;

  const payload: ToastPayload = {
    id: ++counter,
    type,
    title,
    message: cleanMessage,
    duration,
  };
  listeners.forEach(listener => listener(payload));
}

export const showSuccess = (message: string, title?: string) =>
  emitToast('success', message, title);

export const showError = (message: string, title?: string) =>
  emitToast('error', message, title, 4000);

export const showInfo = (message: string, title?: string) =>
  emitToast('info', message, title);

export const showWarning = (message: string, title?: string) =>
  emitToast('warning', message, title, 3600);

export const ToastHost: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -20, duration: 180, useNativeDriver: true }),
    ]).start(() => setToast(null));
  };

  useEffect(() => {
    const onToast: ToastListener = payload => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (!payload) {
        hideToast();
        return;
      }
      setToast(payload);
      opacity.setValue(0);
      translateY.setValue(-20);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();

      timerRef.current = setTimeout(hideToast, payload.duration || 3200);
    };

    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [opacity, translateY]);

  if (!toast) return null;

  const palette = {
    success: { bg: Colors.successSoft, border: Colors.success, accent: Colors.success, Icon: CheckCircle2 },
    error: { bg: Colors.errorSoft, border: Colors.error, accent: Colors.error, Icon: AlertCircle },
    info: { bg: Colors.infoSoft, border: Colors.info, accent: Colors.info, Icon: Info },
    warning: { bg: Colors.warningSoft, border: Colors.warning, accent: Colors.warning, Icon: AlertTriangle },
  }[toast.type];

  const IconComponent = palette.Icon;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { top: insets.top + Spacing.sm, opacity, transform: [{ translateY }] },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={hideToast}
        accessibilityRole="alert"
        style={[
          styles.container,
          { backgroundColor: palette.bg, borderColor: palette.border },
        ]}
      >
        <IconComponent size={20} color={palette.accent} strokeWidth={2} />
        <View style={styles.textWrap}>
          {toast.title ? (
            <AppText variant="label" color={palette.accent} style={styles.title}>
              {toast.title}
            </AppText>
          ) : null}
          <AppText variant="helper" color={Colors.textPrimary} style={styles.message}>
            {toast.message}
          </AppText>
        </View>
        <TouchableOpacity
          onPress={hideToast}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
        >
          <X size={16} color={Colors.textSecondary} strokeWidth={2} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.screenHorizontal,
    right: Spacing.screenHorizontal,
    zIndex: 10000,
    elevation: 10,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 6,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    marginBottom: 2,
  },
  message: {
    ...Typography.helper,
    color: Colors.textPrimary,
  },
});
