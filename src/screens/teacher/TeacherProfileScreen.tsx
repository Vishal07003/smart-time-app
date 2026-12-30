import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, Calendar, ChevronRight, Mail, Shield, User as UserIcon } from 'lucide-react-native';
import { Button, Card, SectionHeader } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { COLORS, RADII, SPACING } from '../../utils/constants';

interface TeacherProfileScreenProps {
  onOpenLeaves?: () => void;
  onOpenAssignments?: () => void;
}

export const TeacherProfileScreen: React.FC<TeacherProfileScreenProps> = ({
  onOpenLeaves,
  onOpenAssignments,
}) => {
  const { user, logout } = useAuth();

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
    user?.username ||
    'Teacher';

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'T';

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Profile</Text>

      <Card style={styles.profileHeaderCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.profileHeaderInfo}>
          <Text style={styles.nameText}>{fullName}</Text>
          <Text style={styles.roleText}>Faculty · {user?.role || 'TEACHER'}</Text>
        </View>
      </Card>

      <SectionHeader title="Account Information" />
      <Card style={styles.infoCard}>
        {user?.email ? (
          <View style={styles.infoRow}>
            <Mail size={18} color={COLORS.textMuted} />
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>
          </View>
        ) : null}

        <View style={[styles.infoRow, user?.email ? styles.infoRowBorder : null]}>
          <UserIcon size={18} color={COLORS.textMuted} />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoValue}>{user?.username || '—'}</Text>
          </View>
        </View>

        <View style={[styles.infoRow, styles.infoRowBorder]}>
          <Shield size={18} color={COLORS.textMuted} />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Role</Text>
            <Text style={styles.infoValue}>{user?.role || 'TEACHER'}</Text>
          </View>
        </View>
      </Card>

      <SectionHeader title="Academic & Leave" />
      <Card style={styles.infoCard}>
        <TouchableOpacity style={styles.menuRow} onPress={onOpenLeaves} activeOpacity={0.75}>
          <View style={styles.menuLeft}>
            <Calendar size={18} color={COLORS.primary} />
            <Text style={styles.menuText}>Leave Management</Text>
          </View>
          <ChevronRight size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.menuRow, styles.infoRowBorder]}
          onPress={onOpenAssignments}
          activeOpacity={0.75}
        >
          <View style={styles.menuLeft}>
            <BookOpen size={18} color={COLORS.primary} />
            <Text style={styles.menuText}>Academic Assignments</Text>
          </View>
          <ChevronRight size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </Card>

      <View style={styles.signOutWrap}>
        <Button title="Sign Out" variant="outline" onPress={handleSignOut} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: 32 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: SPACING.lg },
  profileHeaderCard: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.theoryBadgeBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  profileHeaderInfo: { flex: 1 },
  nameText: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  roleText: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  infoCard: { paddingVertical: SPACING.xs },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.md, gap: SPACING.md },
  infoRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  infoTextWrap: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, textTransform: 'uppercase' },
  infoValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.md },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  menuText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  signOutWrap: { marginTop: SPACING.lg },
});
