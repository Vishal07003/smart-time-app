import {
  BookOpen,
  Calendar,
  LogOut,
  Mail,
  Pencil,
  Phone,
  UserRound,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { authApi } from '../../api/auth';
import {
  AppButton,
  AppCard,
  AppText,
  AppTextInput,
} from '../../components/DesignSystem';
import { showError, showSuccess } from '../../components/Toast';
import { ConfirmationModal } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { Colors, Radius, Sizes, Spacing } from '../../theme/tokens';

export const ProfileScreen: React.FC = () => {
  const { user, studentProfile, logout, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!studentProfile?.division_name) {
      refreshProfile();
    }
  }, []);

  useEffect(() => {
    if (!editing) {
      setFirstName(user?.first_name || '');
      setLastName(user?.last_name || '');
      setPhone(user?.phone || '');
    }
  }, [user, editing]);

  const fullName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : user?.username || 'Student';

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('');

  const divisionObj =
    studentProfile?.division && typeof studentProfile.division === 'object'
      ? studentProfile.division
      : null;

  const programName =
    studentProfile?.program_name ||
    (divisionObj as any)?.program_name ||
    '';

  const semesterLabel = studentProfile?.semester_number
    ? `Semester ${studentProfile.semester_number}`
    : (divisionObj as any)?.semester_number
    ? `Semester ${(divisionObj as any).semester_number}`
    : '';

  const divisionName = studentProfile?.division_name || divisionObj?.name || '';
  const rollNumber = studentProfile?.roll_number || '';
  const hasPlacement = Boolean(programName || semesterLabel || divisionName);

  const subtitleParts = [
    programName,
    semesterLabel,
    divisionName ? `Div ${divisionName}` : '',
  ].filter(Boolean);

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

      await authApi.updateMe({
        first_name: trimmedFirst,
        last_name: trimmedLast,
        phone: trimmedPhone,
      });

      if (studentProfile?.id) {
        await authApi.updateStudentProfile({
          first_name: trimmedFirst,
          last_name: trimmedLast,
          phone: trimmedPhone,
        });
      }

      await refreshProfile();
      setEditing(false);
      showSuccess('Profile updated successfully.');
    } catch (err: any) {
      showError(err?.message || 'Could not update profile.', 'Update Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <AppText variant="title" color={Colors.primary} style={styles.avatarText}>
              {initials || 'ST'}
            </AppText>
          </View>
          <View style={styles.headerMeta}>
            <AppText variant="title" numberOfLines={1}>
              {fullName}
            </AppText>
            <AppText variant="caption" color={Colors.textSecondary} numberOfLines={1}>
              {subtitleParts.length > 0 ? subtitleParts.join(' • ') : 'Academic placement pending'}
            </AppText>
          </View>
        </View>
        {!editing ? (
          <TouchableOpacity
            onPress={handleStartEdit}
            activeOpacity={0.8}
            style={styles.editPill}
          >
            <Pencil size={14} color={Colors.primary} strokeWidth={2} />
            <AppText variant="caption" color={Colors.primary} style={styles.editPillText}>
              Edit Profile
            </AppText>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Academic Details Card (Read-only, Staff-managed) */}
      <AppText variant="label" color={Colors.textSecondary} style={styles.sectionLabel}>
        Academic Details
      </AppText>
      <View style={styles.academicCard}>
        {hasPlacement ? (
          <>
            <AppText variant="caption" color={Colors.textSecondary} style={styles.academicLabel}>
              Program
            </AppText>
            <AppText variant="title" style={styles.academicTitle}>
              {programName || 'Assigned Program'}
            </AppText>
            <View style={styles.pillRow}>
              {semesterLabel ? (
                <View style={styles.infoPill}>
                  <Calendar size={14} color={Colors.primary} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textPrimary} style={styles.infoPillText}>
                    {semesterLabel}
                  </AppText>
                </View>
              ) : null}
              {divisionName ? (
                <View style={styles.infoPill}>
                  <BookOpen size={14} color={Colors.primary} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textPrimary} style={styles.infoPillText}>
                    Division {divisionName}
                  </AppText>
                </View>
              ) : null}
              {rollNumber ? (
                <View style={styles.infoPill}>
                  <UserRound size={14} color={Colors.primary} strokeWidth={2} />
                  <AppText variant="caption" color={Colors.textPrimary} style={styles.infoPillText}>
                    Roll {rollNumber}
                  </AppText>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <View>
            <AppText variant="label" color={Colors.textPrimary} style={styles.academicTitle}>
              Academic placement pending
            </AppText>
            <AppText variant="helper" color={Colors.textSecondary}>
              Program, semester, division, and roll number are assigned by your college staff.
            </AppText>
          </View>
        )}
      </View>

      {/* Contact / Personal Information */}
      <AppText variant="label" color={Colors.textSecondary} style={styles.sectionLabel}>
        {editing ? 'Edit Personal Details' : 'Contact'}
      </AppText>

      {editing ? (
        <AppCard style={styles.card}>
          <AppTextInput
            label="First Name"
            value={firstName}
            onChangeText={setFirstName}
            placeholder="First name"
            autoCapitalize="words"
          />
          <AppTextInput
            label="Last Name"
            value={lastName}
            onChangeText={setLastName}
            placeholder="Last name"
            autoCapitalize="words"
          />
          <AppTextInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            placeholder="Phone number"
            keyboardType="phone-pad"
          />
          <View style={styles.editActions}>
            <AppButton
              label="Cancel"
              variant="secondary"
              onPress={handleCancelEdit}
              style={styles.actionBtn}
            />
            <AppButton
              label="Save Changes"
              onPress={handleSave}
              loading={saving}
              style={styles.actionBtn}
            />
          </View>
        </AppCard>
      ) : (
        <AppCard style={styles.card}>
          <View style={styles.infoRow}>
            <Mail size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="caption" color={Colors.textSecondary} style={styles.infoKey}>
              Email
            </AppText>
            <AppText variant="body" color={Colors.textPrimary} style={styles.infoVal} numberOfLines={1}>
              {user?.email || 'Not provided'}
            </AppText>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Phone size={18} color={Colors.textSecondary} strokeWidth={2} />
            <AppText variant="caption" color={Colors.textSecondary} style={styles.infoKey}>
              Phone
            </AppText>
            <AppText variant="body" color={Colors.textPrimary} style={styles.infoVal} numberOfLines={1}>
              {user?.phone || 'Not provided'}
            </AppText>
          </View>
        </AppCard>
      )}

      {/* Log Out */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setShowLogoutConfirm(true)}
        style={styles.logoutBtn}
      >
        <LogOut size={18} color={Colors.error} strokeWidth={2} />
        <AppText variant="label" color={Colors.error} style={styles.logoutText}>
          Log Out
        </AppText>
      </TouchableOpacity>

      <ConfirmationModal
        visible={showLogoutConfirm}
        title="Log Out"
        message="Are you sure you want to log out of SMART-TIME AI?"
        confirmText="Log Out"
        cancelText="Cancel"
        onConfirm={async () => {
          setShowLogoutConfirm(false);
          await logout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  avatarText: { fontWeight: '700' },
  headerMeta: { flex: 1 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  editPillText: { fontWeight: '600' },
  sectionLabel: { marginBottom: Spacing.sm },
  academicCard: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: '#DDE2FA',
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  academicLabel: { marginBottom: Spacing.xs },
  academicTitle: { marginBottom: Spacing.sm },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.sm,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  infoPillText: { fontWeight: '600' },
  card: { padding: Spacing.lg, marginBottom: Spacing.xl },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  infoKey: { width: 52 },
  infoVal: { flex: 1, textAlign: 'right' },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
  },
  editActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionBtn: { flex: 1 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: Sizes.buttonHeight,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: Sizes.borderWidth,
    borderColor: Colors.border,
  },
  logoutText: { fontWeight: '600' },
});
