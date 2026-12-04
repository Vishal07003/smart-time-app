import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getBaseUrl } from '../../api/client';
import { AlertModal, Button, ConfirmationModal } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { storage } from '../../storage';
import { COLORS } from '../../utils/constants';

interface LoginScreenProps {
  onNavigateRegister: () => void;
  onNavigateVerify: (email?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateRegister,
  onNavigateVerify,
}) => {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // In-app alert modal state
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

  // Verify email prompt modal state
  const [showVerifyPrompt, setShowVerifyPrompt] = useState(false);

  // Server URL settings modal
  const [showConfig, setShowConfig] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  const openConfig = async () => {
    const current = await getBaseUrl();
    setCustomUrl(current);
    setShowConfig(true);
  };

  const saveConfig = async () => {
    if (customUrl.trim()) {
      await storage.setApiBaseUrl(customUrl.trim());
      setAlertConfig({
        visible: true,
        title: 'Server Updated',
        message: `API Base URL set to: ${customUrl.trim()}`,
        type: 'success',
      });
    }
    setShowConfig(false);
  };

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setErrorMessage('Please enter both username/email and password.');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage('');
      await login(identifier.trim(), password);
    } catch (err: any) {
      const msg = err.message || 'Login failed. Please check credentials.';
      setErrorMessage(msg);
      if (msg.toLowerCase().includes('verify your email')) {
        setShowVerifyPrompt(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.configButton} onPress={openConfig}>
            <Text style={styles.configIcon}>⚙️ Server IP</Text>
          </TouchableOpacity>
          <View style={styles.logoBadge}>
            <Text style={styles.logoIcon}>⏱️</Text>
          </View>
          <Text style={styles.appName}>SMART-TIME AI</Text>
          <Text style={styles.subtitle}>Student Academic Portal</Text>
        </View>

        {/* Card Form */}
        <View style={styles.formCard}>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.welcomeSubtitle}>Sign in to view your timetable & classes</Text>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Username or Email</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. student@college.edu"
              placeholderTextColor={COLORS.textMuted}
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>

          <View style={{ marginTop: 8 }}>
            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Need to verify email? </Text>
            <TouchableOpacity onPress={() => onNavigateVerify()}>
              <Text style={styles.linkText}>Verify OTP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Create account link */}
        <View style={styles.bottomSection}>
          <Text style={styles.footerText}>Don't have an account yet? </Text>
          <TouchableOpacity onPress={onNavigateRegister}>
            <Text style={[styles.linkText, { fontWeight: '700' }]}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Server URL Config Modal */}
      <Modal visible={showConfig} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Backend Server URL</Text>
            <Text style={styles.modalDesc}>
              Set the URL of your SMART-TIME backend server (e.g. http://10.0.2.2:8000 for Android emulator or http://YOUR_PC_IP:8000 for real device).
            </Text>
            <TextInput
              style={styles.modalInput}
              value={customUrl}
              onChangeText={setCustomUrl}
              placeholder="http://10.0.2.2:8000"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowConfig(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={saveConfig}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Verification Prompt Modal */}
      <ConfirmationModal
        visible={showVerifyPrompt}
        title="Email Verification Required"
        message="Please verify your student email address before logging in."
        confirmText="Verify Now"
        cancelText="Cancel"
        onConfirm={() => {
          setShowVerifyPrompt(false);
          onNavigateVerify(identifier.includes('@') ? identifier : undefined);
        }}
        onCancel={() => setShowVerifyPrompt(false)}
      />

      {/* In-app Alert Modal */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
    position: 'relative',
  },
  configButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  configIcon: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  logoIcon: {
    fontSize: 30,
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 4,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 14,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '500',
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
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  linkText: {
    color: COLORS.primaryLight,
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: COLORS.cardBg,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 14,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    padding: 12,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
  },
  modalCancelText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalSaveText: {
    color: '#FFF',
    fontWeight: '700',
  },
});
