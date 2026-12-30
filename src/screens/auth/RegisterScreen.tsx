import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../api/auth';
import { AuthHeader } from '../../components/AuthHeader';
import {
  AppButton,
  AppCard,
  AppText,
  AppTextInput,
} from '../../components/DesignSystem';
import { showError, showInfo, showSuccess } from '../../components/Toast';
import { useAuth } from '../../services/AuthContext';
import { Colors, Radius, Spacing } from '../../theme/tokens';

interface RegisterScreenProps {
  onNavigateLogin: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onNavigateLogin,
}) => {
  const { completeSession } = useAuth();
  const scrollViewRef = useRef<any>(null);
  const fullNameRef = useRef<any>(null);
  const emailRef = useRef<any>(null);
  const otpRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);
  const confirmRef = useRef<any>(null);
  const fieldLayoutsRef = useRef<Record<string, { y: number; height: number }>>({});
  const formCardYRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const activeFieldRef = useRef<string | null>(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const ensureFieldVisible = (key: string) => {
    const layout = fieldLayoutsRef.current[key];
    if (!layout || viewportHeightRef.current <= 0) return;

    const clearance = 20;
    const effectiveViewportHeight =
      Platform.OS === 'android'
        ? Math.max(0, viewportHeightRef.current - keyboardHeightRef.current)
        : viewportHeightRef.current;

    const absY = formCardYRef.current + layout.y;
    const fieldBottom = absY + layout.height;
    const visibleTop = scrollOffsetRef.current;
    const visibleBottom = visibleTop + effectiveViewportHeight - clearance;

    if (fieldBottom > visibleBottom) {
      const targetY = fieldBottom - effectiveViewportHeight + clearance;
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, targetY),
        animated: true,
      });
    } else if (absY < visibleTop) {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, absY - clearance),
        animated: true,
      });
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', e => {
      const kbHeight = e.endCoordinates?.height || 0;
      keyboardHeightRef.current = kbHeight;
      setAndroidKeyboardPadding(kbHeight);
      if (activeFieldRef.current) {
        const key = activeFieldRef.current;
        setTimeout(() => ensureFieldVisible(key), 50);
      }
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      keyboardHeightRef.current = 0;
      setAndroidKeyboardPadding(0);
      activeFieldRef.current = null;
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleFieldFocus = (key: string) => {
    activeFieldRef.current = key;
    if (Platform.OS === 'android' && keyboardHeightRef.current === 0) {
      return;
    }
    setTimeout(() => ensureFieldVisible(key), 80);
  };

  const handleSendOtp = async () => {
    if (sendingOtp || verifying) return;
    Keyboard.dismiss();

    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      showError('Please fill in username, email, and password fields.', 'Missing Fields');
      return;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match.', 'Password Mismatch');
      return;
    }

    try {
      setSendingOtp(true);
      if (otpSent) {
        const res = await authApi.resendOtp(email.trim());
        setCooldown(60);
        showInfo(res.message || 'A new 6-digit code was sent to your email.', 'Code Sent');
      } else {
        await authApi.register(
          username.trim(),
          email.trim(),
          password,
          confirmPassword,
          fullName.trim() || undefined
        );
        setOtpSent(true);
        setCooldown(60);
        showSuccess(`Verification code sent to ${email.trim()}.`, 'OTP Sent');
        setTimeout(() => otpRef.current?.focus(), 180);
      }
    } catch (err: any) {
      showError(err?.message || 'Could not send verification code.', 'Registration Error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyAndCreate = async () => {
    if (verifying || sendingOtp) return;
    Keyboard.dismiss();

    if (!otpSent) {
      await handleSendOtp();
      return;
    }
    if (otp.trim().length < 6) {
      showError('Enter the 6-digit verification code sent to your email.', 'Invalid Code');
      return;
    }

    try {
      setVerifying(true);
      const res = await authApi.verifyEmail(email.trim(), otp.trim());
      if (res.tokens && res.user) {
        showSuccess('Account verified successfully.');
        await completeSession(res.user, res.tokens);
        return;
      }
      showSuccess(res.message || 'Your email is verified. Please sign in.');
      onNavigateLogin();
    } catch (err: any) {
      showError(err?.message || 'Invalid or expired verification code.', 'Verification Failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[
            styles.scrollContent,
            Platform.OS === 'android' && androidKeyboardPadding > 0
              ? { paddingBottom: androidKeyboardPadding + 20 }
              : undefined,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onLayout={e => {
            viewportHeightRef.current = e.nativeEvent.layout.height;
          }}
          onScroll={e => {
            scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
        >
            <AuthHeader
              activeTab="REGISTER"
              onSelectLogin={onNavigateLogin}
              onSelectRegister={() => {}}
            />

            <View
              onLayout={e => {
                formCardYRef.current = e.nativeEvent.layout.y;
              }}
            >
              <AppCard style={styles.formCard}>
              <AppText variant="sectionHeading" style={styles.title}>
                Create student account
              </AppText>
              <AppText variant="helper" color={Colors.textSecondary} style={styles.subtitle}>
                Register with your details and verify your email via OTP.
              </AppText>

              <View
                onLayout={e => {
                  const { y, height } = e.nativeEvent.layout;
                  fieldLayoutsRef.current.username = { y, height };
                }}
              >
                <AppTextInput
                  label="Username"
                  value={username}
                  onChangeText={setUsername}
                  placeholder="e.g. aarav_sharma"
                  editable={!otpSent}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={() => handleFieldFocus('username')}
                  onSubmitEditing={() => fullNameRef.current?.focus()}
                />
              </View>

              <View
                onLayout={e => {
                  const { y, height } = e.nativeEvent.layout;
                  fieldLayoutsRef.current.fullName = { y, height };
                }}
              >
                <AppTextInput
                  ref={fullNameRef}
                  label="Full Name"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. Aarav Sharma"
                  editable={!otpSent}
                  autoCapitalize="words"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={() => handleFieldFocus('fullName')}
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              </View>

              <View
                onLayout={e => {
                  const { y, height } = e.nativeEvent.layout;
                  fieldLayoutsRef.current.email = { y, height };
                }}
              >
                <AppTextInput
                  ref={emailRef}
                  label="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="student@college.edu"
                  editable={!otpSent}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={() => handleFieldFocus('email')}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  rightElement={
                    <TouchableOpacity
                      onPress={handleSendOtp}
                      disabled={sendingOtp || cooldown > 0}
                      style={[
                        styles.sendOtpPill,
                        (sendingOtp || cooldown > 0) && styles.sendOtpDisabled,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        color={cooldown > 0 ? Colors.textMuted : Colors.primary}
                        style={styles.sendOtpText}
                      >
                        {sendingOtp
                          ? 'Sending...'
                          : cooldown > 0
                          ? `${cooldown}s`
                          : otpSent
                          ? 'Resend'
                          : 'Send OTP'}
                      </AppText>
                    </TouchableOpacity>
                  }
                />
              </View>

              {otpSent ? (
                <View
                  style={styles.otpBox}
                  onLayout={e => {
                    const { y, height } = e.nativeEvent.layout;
                    fieldLayoutsRef.current.otp = { y, height };
                  }}
                >
                  <View style={styles.otpHeader}>
                    <AppText variant="label" color={Colors.textPrimary}>
                      Verify OTP
                    </AppText>
                    <AppText variant="caption" color={Colors.textMuted}>
                      6-digit code
                    </AppText>
                  </View>
                  <AppTextInput
                    ref={otpRef}
                    value={otp}
                    onChangeText={t => setOtp(t.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="000000"
                    keyboardType="number-pad"
                    returnKeyType="done"
                    maxLength={6}
                    onFocus={() => handleFieldFocus('otp')}
                    onSubmitEditing={handleVerifyAndCreate}
                    style={styles.otpInput}
                  />
                </View>
              ) : null}

              <View
                onLayout={e => {
                  const { y, height } = e.nativeEvent.layout;
                  fieldLayoutsRef.current.password = { y, height };
                }}
              >
                <AppTextInput
                  ref={passwordRef}
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Create a strong password"
                  editable={!otpSent}
                  enablePasswordToggle
                  autoCapitalize="none"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={() => handleFieldFocus('password')}
                  onSubmitEditing={() => confirmRef.current?.focus()}
                />
              </View>

              <View
                onLayout={e => {
                  const { y, height } = e.nativeEvent.layout;
                  fieldLayoutsRef.current.confirm = { y, height };
                }}
              >
                <AppTextInput
                  ref={confirmRef}
                  label="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter password"
                  editable={!otpSent}
                  enablePasswordToggle
                  autoCapitalize="none"
                  returnKeyType="done"
                  onFocus={() => handleFieldFocus('confirm')}
                  onSubmitEditing={handleVerifyAndCreate}
                />
              </View>

              <AppButton
                label={otpSent ? 'Verify & Create Account' : 'Send OTP'}
                onPress={handleVerifyAndCreate}
                loading={otpSent ? verifying : sendingOtp}
                style={styles.submitBtn}
              />
              </AppCard>
            </View>

            <View style={styles.footerRow}>
              <AppText variant="helper" color={Colors.textSecondary}>
                Already have an account?{' '}
              </AppText>
              <TouchableOpacity onPress={onNavigateLogin} accessibilityRole="button">
                <AppText variant="helper" color={Colors.primary} style={styles.linkText}>
                  Login
                </AppText>
              </TouchableOpacity>
            </View>
            <AppText variant="caption" color={Colors.textMuted} style={styles.footerBrand}>
              SMART-TIME AI
            </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  formCard: {
    padding: Spacing.xl,
  },
  title: { marginBottom: Spacing.xs },
  subtitle: { marginBottom: Spacing.xl },
  sendOtpPill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
  },
  sendOtpDisabled: {
    opacity: 0.6,
  },
  sendOtpText: {
    fontWeight: '700',
  },
  otpBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 8,
  },
  submitBtn: { marginTop: Spacing.xs },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  linkText: { fontWeight: '700' },
  footerBrand: {
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
