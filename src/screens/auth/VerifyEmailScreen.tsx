import React, { useEffect, useState } from 'react';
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
import { BackButton } from '../../components/BackButton';
import {
  AppButton,
  AppText,
  AppTextInput,
  StepIndicator,
} from '../../components/DesignSystem';
import { AlertModal } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { Colors, Spacing } from '../../theme/tokens';

const REGISTRATION_STEPS = ['Account', 'Verify Email'];

interface VerifyEmailScreenProps {
  initialEmail?: string;
  onNavigateBack?: () => void;
  onNavigateLogin: () => void;
}

export const VerifyEmailScreen: React.FC<VerifyEmailScreenProps> = ({
  initialEmail = '',
  onNavigateBack,
  onNavigateLogin,
}) => {
  const { completeSession } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttonText?: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
  }>({ visible: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleVerify = async () => {
    if (loading) return;
    Keyboard.dismiss();

    if (!email.trim() || otp.trim().length < 6) {
      setAlertConfig({
        visible: true,
        title: 'Invalid Code',
        message: 'Enter your email and the 6-digit verification code.',
        type: 'error',
      });
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.verifyEmail(email.trim(), otp.trim());
      if (res.tokens && res.user) {
        await completeSession(res.user, res.tokens);
        return;
      }
      setAlertConfig({
        visible: true,
        title: 'Email Verified',
        message:
          res.message || 'Your email is verified. Sign in to complete your academic profile.',
        buttonText: 'Sign In',
        type: 'success',
        onClose: onNavigateLogin,
      });
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Verification Failed',
        message: err?.message || 'Invalid or expired verification code.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    if (!email.trim()) {
      setAlertConfig({
        visible: true,
        title: 'Email Required',
        message: 'Enter your registered email address first.',
        type: 'error',
      });
      return;
    }

    try {
      setResending(true);
      const res = await authApi.resendOtp(email.trim());
      setCooldown(60);
      setAlertConfig({
        visible: true,
        title: 'Code Sent',
        message: res.message || 'A new 6-digit code was sent to your email.',
        type: 'info',
      });
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Resend Failed',
        message: err?.message || 'Could not resend verification code.',
        type: 'error',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.backNav}>
              <BackButton onPress={onNavigateBack || onNavigateLogin} />
            </View>

            <StepIndicator steps={REGISTRATION_STEPS} currentStep={2} />

            <AppText variant="heading" style={styles.title}>
              Verify Your Email
            </AppText>
            <AppText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
              {email.trim()
                ? `Enter the 6-digit code sent to ${email.trim()}.`
                : 'Enter the 6-digit code sent to your email address.'}
            </AppText>

            <AppTextInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="student@college.edu"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />

            <AppTextInput
              label="6-Digit Verification Code"
              value={otp}
              onChangeText={t => setOtp(t.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="000000"
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={handleVerify}
              maxLength={6}
              style={styles.otpInput}
            />

            <AppButton
              label="Verify Email"
              onPress={handleVerify}
              loading={loading}
              style={styles.submitBtn}
            />

            <TouchableOpacity
              onPress={handleResend}
              disabled={resending || cooldown > 0}
              style={styles.resendBtn}
            >
              <AppText
                variant="label"
                color={cooldown > 0 ? Colors.textMuted : Colors.primary}
              >
                {cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : resending
                  ? 'Sending...'
                  : 'Resend OTP code'}
              </AppText>
            </TouchableOpacity>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttonText={alertConfig.buttonText}
        type={alertConfig.type}
        onClose={() => {
          const cb = alertConfig.onClose;
          setAlertConfig(prev => ({ ...prev, visible: false, onClose: undefined }));
          if (cb) cb();
        }}
      />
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
  backNav: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: { marginBottom: Spacing.sm },
  subtitle: { marginBottom: Spacing.xxl },
  otpInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
  },
  submitBtn: { marginTop: Spacing.sm },
  resendBtn: {
    alignItems: 'center',
    marginTop: Spacing.xl,
    padding: Spacing.sm,
  },
});
