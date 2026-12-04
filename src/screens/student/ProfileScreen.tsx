import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { authApi } from '../../api/auth';
import { AlertModal, Button, Card, ConfirmationModal } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { COLORS } from '../../utils/constants';

export const ProfileScreen: React.FC = () => {
  const { user, studentProfile, logout, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  // Sync form inputs with updated user profile
  React.useEffect(() => {
    if (!editing) {
      setFirstName(user?.first_name || '');
      setLastName(user?.last_name || '');
      setPhone(user?.phone || '');
    }
  }, [user, editing]);

  // In-app modal states
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [alertState, setAlertState] = useState<{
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

  const handleStartEdit = () => {
    setFirstName(user?.first_name || '');
    setLastName(user?.last_name || '');
    setPhone(user?.phone || '');
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setFirstName(user?.first_name || '');
    setLastName(user?.last_name || '');
    setPhone(user?.phone || '');
    setEditing(false);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const trimmedFirst = firstName.trim();
      const trimmedLast = lastName.trim();
      const trimmedPhone = phone.trim() || undefined;

      // 1. Update personal details on /api/v1/auth/me/
      try {
        await authApi.updateMe({
          first_name: trimmedFirst,
          last_name: trimmedLast,
          phone: trimmedPhone,
        });
      } catch (authErr) {
        console.log('Update /api/v1/auth/me/ fallback:', authErr);
      }

      // 2. Update student details on /api/v1/students/me/
      await authApi.updateStudentProfile({
        first_name: trimmedFirst,
        last_name: trimmedLast,
        phone: trimmedPhone,
      });

      // 3. Refresh profile and user context
      await refreshProfile();
      setEditing(false);
      setAlertState({
        visible: true,
        title: 'Profile Updated',
        message: 'Your personal details have been updated successfully.',
        type: 'success',
      });
    } catch (e: any) {
      setAlertState({
        visible: true,
        title: 'Update Failed',
        message: e.message || 'Could not update profile details.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`
    : user?.username || 'Student';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.roleTag}>STUDENT</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Academic Details Card */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Academic Information</Text>
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Student Code</Text>
            <Text style={styles.infoValue}>{studentProfile?.student_code || 'N/A'}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Roll Number</Text>
            <Text style={styles.infoValue}>{studentProfile?.roll_number || 'N/A'}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Program</Text>
            <Text style={styles.infoValue}>
              {studentProfile?.program_name || studentProfile?.program_code || 'N/A'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Semester</Text>
            <Text style={styles.infoValue}>
              {studentProfile?.semester_number
                ? `Semester ${studentProfile.semester_number}`
                : studentProfile?.current_semester
                ? `Semester ${studentProfile.current_semester}`
                : 'N/A'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Division</Text>
            <Text style={styles.infoValue}>
              {studentProfile?.division_name ||
                (typeof studentProfile?.division === 'object' && studentProfile?.division?.name) ||
                'N/A'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Practical Batch</Text>
            <Text style={styles.infoValue}>
              {studentProfile?.batch_name ||
                (typeof studentProfile?.batch === 'object' && studentProfile?.batch?.name) ||
                'All Batches'}
            </Text>
          </View>
        </Card>
      </View>

      {/* Personal Info & Edit */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          {!editing ? (
            <TouchableOpacity onPress={handleStartEdit} activeOpacity={0.7}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleCancelEdit} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>

        <Card style={styles.infoCard}>
          {editing ? (
            <View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>First Name</Text>
                <TextInput
                  style={styles.input}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="First name"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Last name"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone (10 digits)</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="e.g. 9876543210"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                />
              </View>

              <Button title="Save Profile" onPress={handleSave} loading={saving} />
            </View>
          ) : (
            <View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Username</Text>
                <Text style={styles.infoValue}>@{user?.username}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>
                  {user?.first_name || user?.last_name
                    ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                    : 'Not configured'}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{user?.phone || 'Not configured'}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email Status</Text>
                <Text style={[styles.infoValue, { color: COLORS.success }]}>
                  {user?.email_verified ? '✓ Verified' : 'Unverified'}
                </Text>
              </View>
            </View>
          )}
        </Card>
      </View>

      {/* Logout button */}
      <View style={styles.logoutSection}>
        <Button
          title="Sign Out"
          variant="danger"
          onPress={handleLogout}
        />
      </View>

      {/* Confirmation Modal for Logout */}
      <ConfirmationModal
        visible={showLogoutConfirm}
        title="Sign Out"
        message="Are you sure you want to log out of SMART-TIME?"
        confirmText="Log Out"
        cancelText="Cancel"
        isDestructive
        onConfirm={async () => {
          setShowLogoutConfirm(false);
          await logout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {/* Alert Modal for updates/errors */}
      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        type={alertState.type}
        onClose={() => setAlertState(prev => ({ ...prev, visible: false }))}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: COLORS.primaryLight,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFF',
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  roleTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryLight,
    backgroundColor: 'rgba(79, 70, 229, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 6,
    letterSpacing: 1,
  },
  email: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  editBtnText: {
    color: COLORS.primaryLight,
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtnText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  infoCard: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  logoutSection: {
    marginTop: 10,
  },
});
