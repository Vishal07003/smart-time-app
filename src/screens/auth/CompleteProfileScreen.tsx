import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../../components/UIComponents';
import { useAuth } from '../../services/AuthContext';
import { authApi } from '../../api/auth';
import { Batch, Division, Program, Semester } from '../../types';
import { COLORS } from '../../utils/constants';

interface CompleteProfileScreenProps {
  onComplete: () => void;
}

export const CompleteProfileScreen: React.FC<CompleteProfileScreenProps> = ({ onComplete }) => {
  const { user, studentProfile, completeProfile } = useAuth();
  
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

  // Master Data Hierarchy: Program -> Semester -> Division -> Practical Batch
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');

  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>('');

  const [divisions, setDivisions] = useState<Division[]>([]);
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>('');

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');

  // Loading States
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadingSemesters, setLoadingSemesters] = useState(false);
  const [loadingDivisions, setLoadingDivisions] = useState(false);
  const [loadingBatches, setLoadingBatches] = useState(false);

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

  // 4. When Division changes -> Load Practical Batches
  useEffect(() => {
    if (!selectedDivisionId) {
      setBatches([]);
      setSelectedBatchId('');
      return;
    }
    let isMounted = true;
    const loadBatches = async () => {
      try {
        setLoadingBatches(true);
        const batchList = await authApi.getBatches(selectedDivisionId);
        if (isMounted) {
          setBatches(batchList);
          if (batchList.length > 0) {
            setSelectedBatchId(batchList[0].id);
          } else {
            setSelectedBatchId('');
          }
        }
      } catch {
        if (isMounted) {
          setBatches([]);
          setSelectedBatchId('');
        }
      } finally {
        if (isMounted) {
          setLoadingBatches(false);
        }
      }
    };
    loadBatches();
    return () => {
      isMounted = false;
    };
  }, [selectedDivisionId]);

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
        batch: selectedBatchId || null,
        admission_year: parsedYear,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim() || undefined,
      });

      // Direct reset/transition to Dashboard
      onComplete();
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not complete profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>🎓</Text>
          </View>
          <Text style={styles.title}>Complete Student Profile</Text>
          <Text style={styles.subtitle}>
            Please fill in your personal and academic details to activate your student account and class timetable.
          </Text>
        </View>

        <View style={styles.formCard}>
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </View>
          ) : null}

          {/* SECTION 1: PERSONAL DETAILS */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>👤 Personal Details</Text>
          </View>

          <View style={styles.readOnlyRow}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Username (Account)</Text>
              <TextInput
                style={[styles.input, styles.readOnlyInput]}
                value={user?.username || ''}
                editable={false}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>Email (Verified)</Text>
              <TextInput
                style={[styles.input, styles.readOnlyInput]}
                value={user?.email || ''}
                editable={false}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>First Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Rahul"
              placeholderTextColor={COLORS.textMuted}
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Last Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Sharma"
              placeholderTextColor={COLORS.textMuted}
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone Number (10 digits)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210"
              placeholderTextColor={COLORS.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          {/* SECTION 2: ACADEMIC DETAILS */}
          <View style={[styles.sectionHeader, { marginTop: 16 }]}>
            <Text style={styles.sectionTitle}>📚 Academic Details</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Student Code / Enrollment ID *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. STU-2024-001"
              placeholderTextColor={COLORS.textMuted}
              value={studentCode}
              onChangeText={setStudentCode}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Roll Number (within division) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 101, A-24"
              placeholderTextColor={COLORS.textMuted}
              value={rollNumber}
              onChangeText={setRollNumber}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Admission Year *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 2024"
              placeholderTextColor={COLORS.textMuted}
              value={admissionYear}
              onChangeText={(text) => {
                const cleaned = text.replace(/[^0-9]/g, '').slice(0, 4);
                setAdmissionYear(cleaned);
              }}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>

          {/* ACADEMIC HIERARCHY SELECTORS */}
          {/* 1. Program Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Academic Program *</Text>
            {loadingPrograms ? (
              <ActivityIndicator size="small" color={COLORS.primaryLight} style={{ marginVertical: 8 }} />
            ) : programs.length === 0 ? (
              <Text style={styles.emptyNotice}>No programs configured. Contact admin.</Text>
            ) : (
              <View style={styles.chipRow}>
                {programs.map((p) => {
                  const isSelected = p.id === selectedProgramId;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedProgramId(p.id)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        {p.code} - {p.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 2. Semester Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Semester *</Text>
            {loadingSemesters ? (
              <ActivityIndicator size="small" color={COLORS.primaryLight} style={{ marginVertical: 8 }} />
            ) : semesters.length === 0 ? (
              <Text style={styles.emptyNotice}>No semesters found for this program.</Text>
            ) : (
              <View style={styles.chipRow}>
                {semesters.map((s) => {
                  const isSelected = s.id === selectedSemesterId;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedSemesterId(s.id)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        Semester {s.number} ({s.academic_year})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 3. Division Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Division / Section *</Text>
            {loadingDivisions ? (
              <ActivityIndicator size="small" color={COLORS.primaryLight} style={{ marginVertical: 8 }} />
            ) : divisions.length === 0 ? (
              <Text style={styles.emptyNotice}>No divisions found for this semester.</Text>
            ) : (
              <View style={styles.chipRow}>
                {divisions.map((d) => {
                  const isSelected = d.id === selectedDivisionId;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedDivisionId(d.id)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        Division {d.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 4. Practical Batch Selection (Optional) */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Practical Batch (Optional)</Text>
            {loadingBatches ? (
              <ActivityIndicator size="small" color={COLORS.primaryLight} style={{ marginVertical: 8 }} />
            ) : batches.length === 0 ? (
              <Text style={styles.emptyNotice}>No batches for this division (optional).</Text>
            ) : (
              <View style={styles.chipRow}>
                <TouchableOpacity
                  style={[styles.chip, !selectedBatchId && styles.chipActive]}
                  onPress={() => setSelectedBatchId('')}
                >
                  <Text style={[styles.chipText, !selectedBatchId && styles.chipTextActive]}>
                    None / All Batches
                  </Text>
                </TouchableOpacity>
                {batches.map((b) => {
                  const isSelected = b.id === selectedBatchId;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSelectedBatchId(b.id)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        Batch {b.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Student Status (Controlled default: Active) */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Student Status</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>ACTIVE (Enrolled)</Text>
            </View>
          </View>

          <View style={{ marginTop: 20 }}>
            <Button
              title="Save & Proceed to Dashboard"
              onPress={handleSubmit}
              loading={submitting}
            />
          </View>
        </View>
      </ScrollView>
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
    marginBottom: 24,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(79, 70, 229, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.4)',
  },
  iconText: {
    fontSize: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  formCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 14,
  },
  errorText: {
    color: '#F87171',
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#EEF2FF',
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  sectionHeader: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  readOnlyRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  readOnlyInput: {
    backgroundColor: '#F1F5F9',
    color: COLORS.textSecondary,
    borderStyle: 'solid',
    borderColor: '#E2E8F0',
  },
  emptyNotice: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  statusBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusBadgeText: {
    color: '#059669',
    fontSize: 13,
    fontWeight: '700',
  },
});
