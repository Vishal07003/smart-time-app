import React, { useRef, useState } from 'react';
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
import { AppButton, AppText, AppTextInput } from '../../components/DesignSystem';
import { AlertModal, ConfirmationModal } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { Colors, Radius, Spacing } from '../../theme/tokens';

interface LoginScreenProps {
  onNavigateRegister: () => void;
  onNavigateVerify: (email?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateRegister,
  onNavigateVerify,
}) => {
  const { login } = useAuth();
  const passwordRef = useRef<any>(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [identifierError, setIdentifierError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const [showVerifyPrompt, setShowVerifyPrompt] = useState(false);

  const showToast = (title: string, message: string, type: 'success' | 'error' | 'info') => {
    setAlertConfig({ visible: true, title, message, type });
  };

  const handleLogin = async () => {
    if (loading) return;
    Keyboard.dismiss();

    const trimmedId = identifier.trim();
    let hasError = false;
    setIdentifierError('');
    setPasswordError('');

    if (!trimmedId) {
      setIdentifierError('Enter your username or email.');
      hasError = true;
    }
    if (!password) {
      setPasswordError('Enter your password.');
      hasError = true;
    }
    if (hasError) return;

    try {
      setLoading(true);
      await login(trimmedId, password);
    } catch (err: any) {
      const msg =
        err?.message || 'Invalid credentials. Please check your username/email and password.';
      if (msg.toLowerCase().includes('verify your email')) {
        setShowVerifyPrompt(true);
      } else {
        showToast('Sign In Failed', msg, 'error');
      }
    } finally {
      setLoading(false);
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
            {/* Brand & Heading */}
            <View style={styles.brandBlock}>
              <View style={styles.logoMark}>
                <AppText variant="sectionHeading" color={Colors.surface} style={styles.logoText}>
                  ST
                </AppText>
              </View>
              <AppText variant="heading" style={styles.brandTitle}>
                SMART-TIME AI
              </AppText>
              <AppText variant="body" color={Colors.textSecondary} style={styles.brandSubtitle}>
                Sign in to access your academic schedule
              </AppText>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <AppTextInput
                label="Username or Email"
                value={identifier}
                onChangeText={t => {
                  setIdentifier(t);
                  if (identifierError) setIdentifierError('');
                }}
                placeholder="Enter username or email"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => passwordRef.current?.focus()}
                error={identifierError}
                accessibilityLabel="Username or email"
              />

              <AppTextInput
                ref={passwordRef}
                label="Password"
                value={password}
                onChangeText={t => {
                  setPassword(t);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Enter password"
                enablePasswordToggle
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                error={passwordError}
                accessibilityLabel="Password"
              />

              <AppButton
                label="Sign In"
                onPress={handleLogin}
                loading={loading}
                style={styles.submitBtn}
              />

              <View style={styles.registerRow}>
                <AppText variant="body" color={Colors.textSecondary}>
                  New student?{' '}
                </AppText>
                <TouchableOpacity onPress={onNavigateRegister} accessibilityRole="button">
                  <AppText variant="body" color={Colors.primary} style={styles.linkText}>
                    Create account
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />

      <ConfirmationModal
        visible={showVerifyPrompt}
        title="Verify Email Required"
        message="Please verify your email address before signing in."
        confirmText="Verify Now"
        cancelText="Later"
        onConfirm={() => {
          setShowVerifyPrompt(false);
          onNavigateVerify(identifier.trim());
        }}
        onCancel={() => setShowVerifyPrompt(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screenHorizontal,
    paddingVertical: Spacing.xxxl,
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: Spacing.xxxl + Spacing.sm,
  },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  logoText: {
    letterSpacing: 1,
  },
  brandTitle: {
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  brandSubtitle: {
    textAlign: 'center',
    paddingHorizontal: Spacing.sm,
  },
  form: {
    width: '100%',
  },
  toggleBtn: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  submitBtn: {
    marginTop: Spacing.sm,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xxl,
  },
  linkText: {
    fontWeight: '600',
  },
});
