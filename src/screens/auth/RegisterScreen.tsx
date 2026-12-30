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
import { showError, showSuccess } from '../../components/Toast';
import { Colors, Spacing } from '../../theme/tokens';

const REGISTRATION_STEPS = ['Account', 'Verify Email'];

interface RegisterScreenProps {
  onNavigateLogin: () => void;
  onNavigateVerify: (email: string) => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onNavigateLogin,
  onNavigateVerify,
}) => {
  const scrollViewRef = useRef<any>(null);
  const fullNameRef = useRef<any>(null);
  const emailRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);
  const confirmRef = useRef<any>(null);
  const fieldLayoutsRef = useRef<Record<string, { y: number; height: number }>>({});
  const scrollOffsetRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const activeFieldRef = useRef<string | null>(null);
  const [androidKeyboardPadding, setAndroidKeyboardPadding] = useState(0);

  const ensureFieldVisible = (key: string) => {
    const layout = fieldLayoutsRef.current[key];
    if (!layout || viewportHeightRef.current <= 0) return;

    const clearance = 20;
    const effectiveViewportHeight =
      Platform.OS === 'android'
        ? Math.max(0, viewportHeightRef.current - keyboardHeightRef.current)
        : viewportHeightRef.current;

    const fieldBottom = layout.y + layout.height;
    const visibleTop = scrollOffsetRef.current;
    const visibleBottom = visibleTop + effectiveViewportHeight - clearance;

    if (fieldBottom > visibleBottom) {
      const targetY = fieldBottom - effectiveViewportHeight + clearance;
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, targetY),
        animated: true,
      });
    } else if (layout.y < visibleTop) {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, layout.y - clearance),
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
      // Wait for keyboardDidShow so we use the actual keyboard height
      return;
    }
    setTimeout(() => ensureFieldVisible(key), 80);
  };

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (loading) return;
    Keyboard.dismiss();

    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      showError('Please fill in all registration fields.', 'Missing Fields');
      return;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match.', 'Password Mismatch');
      return;
    }

    try {
      setLoading(true);
      await authApi.register(
        username.trim(),
        email.trim(),
        password,
        confirmPassword,
        fullName.trim() || undefined
      );
      showSuccess(`Verification code sent to ${email.trim()}.`, 'Code Sent');
      onNavigateVerify(email.trim());
    } catch (err: any) {
      showError(err?.message || 'Registration failed. Please check your inputs.', 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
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
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                blurOnSubmit={false}
                onFocus={() => handleFieldFocus('email')}
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>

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
                enablePasswordToggle
                autoCapitalize="none"
                returnKeyType="done"
                onFocus={() => handleFieldFocus('confirm')}
                onSubmitEditing={handleRegister}
              />
            </View>

            <AppButton
              label="Register"
              onPress={handleRegister}
              loading={loading}
              style={styles.submitBtn}
            />
            </AppCard>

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
              SMART-TIME AI • Student App
            </AppText>
          </ScrollView>
        </TouchableWithoutFeedback>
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
