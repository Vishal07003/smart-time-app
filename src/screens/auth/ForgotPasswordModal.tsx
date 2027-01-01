import { CheckCircle2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../../api/auth';
import { Colors, Spacing } from '../../theme/tokens';
import { BackButton } from '../../components/BackButton';
import { AppButton, AppCard, AppText, AppTextInput } from '../../components/DesignSystem';
import { showError, showInfo, showSuccess } from '../../components/Toast';

type Step = 'EMAIL' | 'OTP' | 'PASSWORD' | 'SUCCESS';

interface ForgotPasswordModalProps {
  visible: boolean;
  initialEmail?: string;
  onClose: () => void;
}

function maskEmail(raw: string): string {
  const trimmed = raw.trim();
  const at = trimmed.indexOf('@');
  if (at <= 1) return trimmed;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at);
  const masked =
    local.length <= 2
      ? `${local[0]}*`
      : `${local[0]}${'*'.repeat(Math.min(4, local.length - 2))}${local[local.length - 1]}`;
  return `${masked}${domain}`;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  visible,
  initialEmail = '',
  onClose,
}) => {
  const [step, setStep] = useState<Step>('EMAIL');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  // Transient in-memory reset authorization token (never persisted or logged)
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (visible) {
      setStep('EMAIL');
      setEmail(initialEmail);
      setOtp('');
      setResetToken(null);
      setNewPassword('');
      setConfirmPassword('');
      setCooldown(0);
    }
  }, [visible, initialEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleBack = () => {
    if (step === 'OTP') {
      setStep('EMAIL');
    } else if (step === 'PASSWORD') {
      setResetToken(null);
      setStep('OTP');
    } else {
      onClose();
    }
  };

  const handleSendOtp = async () => {
    const clean = email.trim();
    if (!clean || !clean.includes('@')) {
      showError('Enter your registered email address.', 'Invalid Email');
      return;
    }
    try {
      setSubmitting(true);
      const res = await authApi.forgotPassword(clean);
      setCooldown(60);
      setStep('OTP');
      showInfo(
        res.message || 'If that email is registered, a 6-digit verification code has been sent.',
        'Code Sent'
      );
    } catch (err: any) {
      showError(err?.message || 'Could not send verification code.', 'Request Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.replace(/[^0-9]/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      showError('Enter the 6-digit verification code.', 'Invalid Code');
      return;
    }
    try {
      setSubmitting(true);
      const res = await authApi.verifyPasswordResetOtp(email.trim(), cleanOtp);
      if (!res.reset_token) {
        showError('Verification did not return a reset session. Please try again.');
        return;
      }
      setResetToken(res.reset_token);
      setStep('PASSWORD');
      showSuccess('Code verified. Create a new password.');
    } catch (err: any) {
      showError(err?.message || 'Invalid or expired verification code.', 'Verification Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetToken) {
      setStep('EMAIL');
      showError('Reset session expired. Please request a new code.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      showError('Password must be at least 8 characters long.', 'Weak Password');
      return;
    }
    if (newPassword !== confirmPassword) {
      showError('Passwords do not match.', 'Password Mismatch');
      return;
    }
    try {
      setSubmitting(true);
      await authApi.resetPasswordWithToken(resetToken, newPassword, confirmPassword);
      setResetToken(null);
      setStep('SUCCESS');
    } catch (err: any) {
      showError(err?.message || 'Could not reset password.', 'Reset Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleBack}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {step !== 'SUCCESS' ? (
              <View style={styles.topRow}>
                <BackButton onPress={handleBack} />
              </View>
            ) : null}

            {step === 'EMAIL' ? (
              <AppCard style={styles.card}>
                <AppText variant="heading" style={styles.title}>
                  Forgot Password?
                </AppText>
                <AppText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
                  Enter your registered email address. We'll send you a verification code.
                </AppText>
                <AppTextInput
                  label="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@college.edu"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleSendOtp}
                />
                <AppButton
                  label="Send OTP"
                  onPress={handleSendOtp}
                  loading={submitting}
                  style={styles.btn}
                />
                <TouchableOpacity onPress={onClose} style={styles.textAction}>
                  <AppText variant="label" color={Colors.textSecondary}>
                    Back to Login
                  </AppText>
                </TouchableOpacity>
              </AppCard>
            ) : null}

            {step === 'OTP' ? (
              <AppCard style={styles.card}>
                <AppText variant="heading" style={styles.title}>
                  Verify Your Email
                </AppText>
                <AppText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
                  Enter the 6-digit code sent to {maskEmail(email)}.
                </AppText>
                <AppTextInput
                  label="6-Digit OTP Code"
                  value={otp}
                  onChangeText={t => setOtp(t.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="000000"
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyOtp}
                  style={styles.otpInput}
                />
                <AppButton
                  label="Verify OTP"
                  onPress={handleVerifyOtp}
                  loading={submitting}
                  style={styles.btn}
                />
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={submitting || cooldown > 0}
                  style={styles.textAction}
                >
                  <AppText
                    variant="label"
                    color={cooldown > 0 ? Colors.textMuted : Colors.primary}
                  >
                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setStep('EMAIL')} style={styles.textAction}>
                  <AppText variant="caption" color={Colors.textSecondary}>
                    Change Email
                  </AppText>
                </TouchableOpacity>
              </AppCard>
            ) : null}

            {step === 'PASSWORD' ? (
              <AppCard style={styles.card}>
                <AppText variant="heading" style={styles.title}>
                  Create New Password
                </AppText>
                <AppText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
                  Choose a strong password (at least 8 characters) for your account.
                </AppText>
                <AppTextInput
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Enter new password"
                  enablePasswordToggle
                  autoCapitalize="none"
                />
                <AppTextInput
                  label="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  enablePasswordToggle
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleResetPassword}
                />
                <AppButton
                  label="Reset Password"
                  onPress={handleResetPassword}
                  loading={submitting}
                  style={styles.btn}
                />
              </AppCard>
            ) : null}

            {step === 'SUCCESS' ? (
              <AppCard style={styles.successCard}>
                <CheckCircle2
                  size={52}
                  color={Colors.success}
                  strokeWidth={2}
                  style={styles.successIcon}
                />
                <AppText variant="heading" style={styles.successTitle}>
                  Password Reset Successful
                </AppText>
                <AppText variant="body" color={Colors.textSecondary} style={styles.successBody}>
                  Your password has been updated. Please log in with your new password.
                </AppText>
                <AppButton label="Back to Login" onPress={onClose} style={styles.btn} />
              </AppCard>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  topRow: {
    alignSelf: 'flex-start',
    marginBottom: Spacing.lg,
  },
  card: { padding: Spacing.xl },
  title: { marginBottom: Spacing.xs },
  subtitle: { marginBottom: Spacing.xl },
  otpInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
  },
  btn: { width: '100%', marginTop: Spacing.xs },
  textAction: {
    alignItems: 'center',
    marginTop: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  successCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    marginTop: Spacing.xxxl,
  },
  successIcon: { marginBottom: Spacing.lg },
  successTitle: { textAlign: 'center', marginBottom: Spacing.sm },
  successBody: { textAlign: 'center', marginBottom: Spacing.xl },
});
