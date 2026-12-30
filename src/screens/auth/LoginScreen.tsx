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
import { AuthHeader } from '../../components/AuthHeader';
import { AppButton, AppCard, AppText, AppTextInput } from '../../components/DesignSystem';
import { showError } from '../../components/Toast';
import { ConfirmationModal } from '../../components/UIComponents';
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

  const [showVerifyPrompt, setShowVerifyPrompt] = useState(false);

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
        showError(msg, 'Sign In Failed');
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
            <AuthHeader
              activeTab="LOGIN"
              onSelectLogin={() => {}}
              onSelectRegister={onNavigateRegister}
            />

            {/* Form Card */}
            <AppCard style={styles.formCard}>
              <AppText variant="sectionHeading" style={styles.cardTitle}>
                Welcome back
              </AppText>
              <AppText variant="helper" color={Colors.textSecondary} style={styles.cardSubtitle}>
                Sign in with your account credentials to continue.
              </AppText>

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
                label="Login"
                onPress={handleLogin}
                loading={loading}
                style={styles.submitBtn}
              />
            </AppCard>

            <View style={styles.registerRow}>
              <AppText variant="helper" color={Colors.textSecondary}>
                Don't have an account?{' '}
              </AppText>
              <TouchableOpacity onPress={onNavigateRegister} accessibilityRole="button">
                <AppText variant="helper" color={Colors.primary} style={styles.linkText}>
                  Register
                </AppText>
              </TouchableOpacity>
            </View>
            <AppText variant="caption" color={Colors.textMuted} style={styles.footerBrand}>
              SMART-TIME AI • Student App
            </AppText>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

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
  formCard: {
    padding: Spacing.xl,
  },
  cardTitle: {
    marginBottom: Spacing.xs,
  },
  cardSubtitle: {
    marginBottom: Spacing.xl,
  },
  submitBtn: {
    marginTop: Spacing.xs,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  linkText: {
    fontWeight: '700',
  },
  footerBrand: {
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
