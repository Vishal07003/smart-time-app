import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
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
import { useAuth } from '../../services/AuthContext';
import { Colors, Radius, Spacing } from '../../theme/tokens';
import { Division, Program, Semester } from '../../types';

const REGISTRATION_STEPS = ['Account', 'Verify Email', 'Profile'];

interface CompleteProfileScreenProps {
  onComplete: () => void;
  onBack?: () => void;
}

export const CompleteProfileScreen: React.FC<CompleteProfileScreenProps> = ({
  onComplete,
  onBack,
}) => {
  const { user, studentProfile, completeProfile, logout } = useAuth();

  // Personal Details
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Academic Details
  const [studentCode, setStudentCode] = useState(
    studentProfile?.student_code ||
      (user?.username ? `STU-${user.username.toUpperCase()}` : '')
  );
  const [rollNumber, setRollNumber] = useState(studentProfile?.roll_number || '');
  const [admissionYear, setAdmissionYear] = useState(
    studentProfile?.admission_year?.toString() || new Date().getFullYear().toString()
  );

  // Master Data Hierarchy: Program -> Semester -> Division
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');

  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>('');

  const [divisions, setDivisions] = useState<Division[]>([]);
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('');

  // Loading States
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadingSemesters, setLoadingSemesters] = useState(false);
  const [loadingDivisions, setLoadingDivisions] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // 1. Load Programs on Mount
  useEffect(() => {
    let isMounted = true;
    const loadPrograms = async () => {
      try {
        setLoadingPrograms(true);
        const progList = await authApi.getPrograms();
        if (isMounted) {
          setPrograms(progList);
          if (progList.length > 0) {
            setSelectedProgramId(progList[0].id);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(err.message || 'Failed to load academic programs.');
        }
      } finally {
        if (isMounted) {
          setLoadingPrograms(false);
        }
      }
    };
    loadPrograms();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. When Program changes -> Load Semesters
  useEffect(() => {
    if (!selectedProgramId) {
      setSemesters([]);
      setSelectedSemesterId('');
      return;
    }
    let isMounted = true;
    const loadSemesters = async () => {
      try {
        setLoadingSemesters(true);
        const semList = await authApi.getSemesters(selectedProgramId);
        if (isMounted) {
          setSemesters(semList);
          if (semList.length > 0) {
            setSelectedSemesterId(semList[0].id);
          } else {
            setSelectedSemesterId('');
          }
        }
      } catch {
        if (isMounted) {
          setSemesters([]);
          setSelectedSemesterId('');
        }
      } finally {
        if (isMounted) {
          setLoadingSemesters(false);
        }
      }
    };
    loadSemesters();
    return () => {
      isMounted = false;
    };
  }, [selectedProgramId]);

  // 3. When Semester changes -> Load Divisions
  useEffect(() => {
    if (!selectedSemesterId) {
      setDivisions([]);
      setSelectedDivisionId('');
      return;
    }
    let isMounted = true;
    const loadDivisions = async () => {
      try {
        setLoadingDivisions(true);
        const divList = await authApi.getDivisions(selectedSemesterId);
        if (isMounted) {
          setDivisions(divList);
          if (divList.length > 0) {
            setSelectedDivisionId(divList[0].id);
          } else {
            setSelectedDivisionId('');
          }
        }
      } catch {
        if (isMounted) {
          setDivisions([]);
          setSelectedDivisionId('');
        }
      } finally {
        if (isMounted) {
          setLoadingDivisions(false);
        }
      }
    };
    loadDivisions();
    return () => {
      isMounted = false;
    };
  }, [selectedSemesterId]);

  const handleSubmit = async () => {
    if (!firstName.trim()) {
      setErrorMessage('Please enter your first name.');
      return;
    }
    if (!studentCode.trim()) {
      setErrorMessage('Please enter your student code.');
      return;
    }
    if (!rollNumber.trim()) {
      setErrorMessage('Please enter your roll number.');
      return;
    }
    if (!selectedProgramId) {
      setErrorMessage('Please select an academic program.');
      return;
    }
    if (!selectedSemesterId) {
      setErrorMessage('Please select a semester.');
      return;
    }
    if (!selectedDivisionId) {
      setErrorMessage('Please select your division.');
      return;
    }

    const parsedYear = parseInt(admissionYear.trim(), 10);
    if (isNaN(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
      setErrorMessage('Please enter a valid admission year (e.g. 2024).');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage('');
      await completeProfile({
        student_code: studentCode.trim(),
        roll_number: rollNumber.trim(),
        division: selectedDivisionId,
        admission_year: parsedYear,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim() || undefined,
      });

      onComplete();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not complete profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.backNav}>
            <BackButton onPress={onBack || logout} />
          </View>

          <StepIndicator steps={REGISTRATION_STEPS} currentStep={3} />

          <AppText variant="heading" style={styles.title}>
            Complete Student Profile
          </AppText>
          <AppText variant="body" color={Colors.textSecondary} style={styles.subtitle}>
            Fill in your personal and academic details to activate your account and timetable.
          </AppText>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <AppText variant="helper" color={Colors.error} style={styles.errorText}>
                {errorMessage}
              </AppText>
            </View>
          ) : null}

          {/* SECTION 1: PERSONAL DETAILS */}
          <AppText variant="sectionHeading" style={styles.sectionHeading}>
            Personal Details
          </AppText>

          <AppTextInput
            label="Username"
            value={user?.username || ''}
            editable={false}
            style={styles.readOnlyInput}
          />

          <AppTextInput
            label="Email (Verified)"
            value={user?.email || ''}
            editable={false}
            style={styles.readOnlyInput}
          />

          <AppTextInput
            label="First Name *"
            placeholder="e.g. Rahul"
            value={firstName}
            onChangeText={setFirstName}
            autoCapitalize="words"
          />

          <AppTextInput
            label="Last Name"
            placeholder="e.g. Sharma"
            value={lastName}
            onChangeText={setLastName}
            autoCapitalize="words"
          />

          <AppTextInput
            label="Phone Number"
            placeholder="e.g. 9876543210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          {/* SECTION 2: ACADEMIC DETAILS */}
          <AppText variant="sectionHeading" style={[styles.sectionHeading, styles.sectionGap]}>
            Academic Details
          </AppText>

          <AppTextInput
            label="Student Code / Enrollment ID *"
            placeholder="e.g. STU-2024-001"
            value={studentCode}
            onChangeText={setStudentCode}
            autoCapitalize="characters"
          />

          <AppTextInput
            label="Roll Number *"
            placeholder="e.g. 101, A-24"
            value={rollNumber}
            onChangeText={setRollNumber}
            autoCapitalize="characters"
          />

          <AppTextInput
            label="Admission Year *"
            placeholder="e.g. 2024"
            value={admissionYear}
            onChangeText={text => {
              const cleaned = text.replace(/[^0-9]/g, '').slice(0, 4);
              setAdmissionYear(cleaned);
            }}
            keyboardType="number-pad"
            maxLength={4}
          />

          {/* 1. Program Selection */}
          <View style={styles.selectorGroup}>
            <AppText variant="label" style={styles.selectorLabel}>
              Academic Program *
            </AppText>
            {loadingPrograms ? (
              <ActivityIndicator size="small" color={Colors.primary} style={styles.loader} />
            ) : programs.length === 0 ? (
              <AppText variant="helper" color={Colors.textMuted}>
                No programs configured. Contact admin.
              </AppText>
            ) : (
              <View style={styles.chipRow}>
                {programs.map(p => {
                  const isSelected = p.id === selectedProgramId;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedProgramId(p.id)}
                    >
                      <AppText
                        variant="helper"
                        color={isSelected ? Colors.primary : Colors.textSecondary}
                        style={isSelected ? styles.chipTextActive : styles.chipText}
                      >
                        {p.code} - {p.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 2. Semester Selection */}
          <View style={styles.selectorGroup}>
            <AppText variant="label" style={styles.selectorLabel}>
              Semester *
            </AppText>
            {loadingSemesters ? (
              <ActivityIndicator size="small" color={Colors.primary} style={styles.loader} />
            ) : semesters.length === 0 ? (
              <AppText variant="helper" color={Colors.textMuted}>
                No semesters found for this program.
              </AppText>
            ) : (
              <View style={styles.chipRow}>
                {semesters.map(s => {
                  const isSelected = s.id === selectedSemesterId;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedSemesterId(s.id)}
                    >
                      <AppText
                        variant="helper"
                        color={isSelected ? Colors.primary : Colors.textSecondary}
                        style={isSelected ? styles.chipTextActive : styles.chipText}
                      >
                        Sem {s.number} ({s.academic_year})
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 3. Division Selection */}
          <View style={styles.selectorGroup}>
            <AppText variant="label" style={styles.selectorLabel}>
              Division / Section *
            </AppText>
            {loadingDivisions ? (
              <ActivityIndicator size="small" color={Colors.primary} style={styles.loader} />
            ) : divisions.length === 0 ? (
              <AppText variant="helper" color={Colors.textMuted}>
                No divisions found for this semester.
              </AppText>
            ) : (
              <View style={styles.chipRow}>
                {divisions.map(d => {
                  const isSelected = d.id === selectedDivisionId;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedDivisionId(d.id)}
                    >
                      <AppText
                        variant="helper"
                        color={isSelected ? Colors.primary : Colors.textSecondary}
                        style={isSelected ? styles.chipTextActive : styles.chipText}
                      >
                        Division {d.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Student Status */}
          <View style={styles.selectorGroup}>
            <AppText variant="label" style={styles.selectorLabel}>
              Student Status
            </AppText>
            <View style={styles.statusBadge}>
              <AppText variant="helper" color={Colors.success} style={styles.statusBadgeText}>
                ACTIVE (Enrolled)
              </AppText>
            </View>
          </View>

          <AppButton
            label="Save & Proceed to Dashboard"
            onPress={handleSubmit}
            loading={submitting}
            style={styles.submitBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  backNav: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  errorBox: {
    backgroundColor: Colors.errorSoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.error,
    marginBottom: Spacing.lg,
  },
  errorText: {
    fontWeight: '600',
  },
  sectionHeading: {
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionGap: {
    marginTop: Spacing.lg,
  },
  readOnlyInput: {
    color: Colors.textSecondary,
  },
  selectorGroup: {
    marginBottom: Spacing.lg + 2,
  },
  selectorLabel: {
    marginBottom: Spacing.sm,
  },
  loader: {
    marginVertical: Spacing.sm,
    alignSelf: 'flex-start',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  chipText: {
    fontWeight: '500',
  },
  chipTextActive: {
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.success,
  },
  statusBadgeText: {
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: Spacing.md,
  },
});
