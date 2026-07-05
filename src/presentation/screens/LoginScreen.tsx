import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    Alert, ScrollView, ActivityIndicator
} from 'react-native';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../core/theme/ThemeProvider';
import DateTimePicker from '@react-native-community/datetimepicker';
import { sendOTP } from '../../data/firebase/authService';
import { saveMemberProfile, getMemberProfile } from '../../data/firebase/firestoreService';
import { setUserName, setUserBirthDate, setGuestMode, clearGuestMode } from '../store/slices/appSlice';

type LoginStep = 'enter_mobile' | 'enter_otp' | 'complete_profile';

export const LoginScreen = () => {
    const { theme, isDark } = useTheme();
    const { t } = useTranslation();
    const dispatch = useDispatch();

    // Navigation and status states
    const [currentStep, setCurrentStep] = useState<LoginStep>('enter_mobile');
    const [loading, setLoading] = useState(false);

    // Form inputs state
    const [mobile, setMobile] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [name, setName] = useState('');
    const [birthDate, setBirthDate] = useState<Date | null>(null);
    const [city, setCity] = useState('');
    const [profession, setProfession] = useState('');
    
    // Internal Auth State
    const [confirmationResult, setConfirmationResult] = useState<any>(null);
    const [authenticatedUid, setAuthenticatedUid] = useState<string | null>(null);
    
    // UI Datepicker state
    const [showDatePicker, setShowDatePicker] = useState(false);

    const onDateChange = (_event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) {
            setBirthDate(selectedDate);
        }
    };

    const handleSendOTP = async () => {
        const trimmedMobile = mobile.trim();
        if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
            Alert.alert('', t('login.mobileInvalid'));
            return;
        }

        setLoading(true);
        try {
            // Initiate Phone OTP (dev verifier uses Mock confirmation check)
            const result = await sendOTP(trimmedMobile);
            setConfirmationResult(result);
            setCurrentStep('enter_otp');
        } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to send OTP code.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async () => {
        const trimmedCode = otpCode.trim();
        if (!/^\d{6}$/.test(trimmedCode)) {
            Alert.alert('', 'Please enter a valid 6-digit OTP code.');
            return;
        }

        setLoading(true);
        try {
            const result = await confirmationResult.confirm(trimmedCode);
            const user = result.user;
            setAuthenticatedUid(user.uid);
            console.log('[Login] Verified Phone User UID:', user.uid);

            // Fetch user profile to check if they are a new user
            const profile = await getMemberProfile(user.uid);
            if (profile) {
                // Profile exists! Complete login directly.
                dispatch(setUserName(profile.fullName));
                if (profile.birthDate) dispatch(setUserBirthDate(profile.birthDate));
                dispatch(clearGuestMode());
                console.log('[Login] Profile exists, logged in successfully.');
            } else {
                // New user! Move to profile completion onboarding step.
                setCurrentStep('complete_profile');
            }
        } catch (e: any) {
            Alert.alert('Error', e?.message || 'OTP Verification failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteProfile = async () => {
        const trimmedName = name.trim();
        const trimmedMobile = mobile.trim() || '9876543210';
        if (!trimmedName) {
            Alert.alert('', t('login.nameRequired'));
            return;
        }
        if (!birthDate) {
            Alert.alert('', t('login.dateRequired'));
            return;
        }
        if (!authenticatedUid) return;

        setLoading(true);
        try {
            const birthDateISO = birthDate.toISOString();
            
            // Save basic profile
            await saveMemberProfile(authenticatedUid, {
                fullName: trimmedName,
                birthDate: birthDateISO,
                phoneNumber: trimmedMobile,
                city: city.trim(),
                profession: profession.trim(),
                approvalStatus: 'pending'
            });

            dispatch(setUserName(trimmedName));
            dispatch(setUserBirthDate(birthDateISO));
            dispatch(clearGuestMode());

            Alert.alert('Success', 'Profile completed and submitted for moderation!');
        } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to complete profile registration.');
        } finally {
            setLoading(false);
        }
    };

    const handleSkip = () => {
        dispatch(setGuestMode());
    };

    const handleGoBack = () => {
        if (currentStep === 'enter_otp') setCurrentStep('enter_mobile');
    };

    // ────────────────────────────────────────────────
    // STEP 1: MOBILE NUMBER ENTRY
    // ────────────────────────────────────────────────
    if (currentStep === 'enter_mobile') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]} contentContainerStyle={styles.contentContainer}>
                <Text style={[styles.title, { color: theme.primary }]}>🙏 {t('login.title')}</Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{t('login.subtitle')}</Text>

                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('login.mobile')}</Text>
                    <TextInput
                        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        placeholder="e.g. 9876543210"
                        placeholderTextColor={theme.textSecondary}
                        keyboardType="phone-pad"
                        maxLength={10}
                        value={mobile}
                        onChangeText={setMobile}
                    />

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: theme.primary, opacity: loading ? 0.6 : 1 }]}
                        onPress={handleSendOTP}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Get OTP Code</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.skipButton, { borderColor: theme.border }]} onPress={handleSkip}>
                        <Text style={[styles.skipButtonText, { color: theme.textSecondary }]}>{t('login.skip')}</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // STEP 2: OTP VERIFICATION
    // ────────────────────────────────────────────────
    if (currentStep === 'enter_otp') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]} contentContainerStyle={styles.contentContainer}>
                <Text style={[styles.title, { color: theme.primary }]}>🔑 {t('profile.otpTitle')}</Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Enter OTP sent to +91 {mobile}</Text>

                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('profile.otpPlaceholder')}</Text>
                    <TextInput
                        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        placeholder="123456"
                        placeholderTextColor={theme.textSecondary}
                        keyboardType="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChangeText={setOtpCode}
                    />

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: theme.primary, opacity: loading ? 0.6 : 1 }]}
                        onPress={handleVerifyOTP}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('profile.otpButton')}</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.skipButton, { borderColor: theme.border }]} onPress={handleGoBack}>
                        <Text style={[styles.skipButtonText, { color: theme.textSecondary }]}>Change Phone Number</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // STEP 3: ONOARDING PROFILE COMPLETION
    // ────────────────────────────────────────────────
    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]} contentContainerStyle={styles.contentContainer}>
            <Text style={[styles.title, { color: theme.primary }]}>👤 {t('profile.completeProfile')}</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{t('profile.completeProfileSubtitle')}</Text>

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                {/* Full Name */}
                <Text style={[styles.label, { color: theme.textSecondary }]}>{t('login.name')}</Text>
                <TextInput
                    style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                    placeholder={t('login.namePlaceholder')}
                    placeholderTextColor={theme.textSecondary}
                    value={name}
                    onChangeText={setName}
                />

                {/* Birthdate */}
                <Text style={[styles.label, { color: theme.textSecondary }]}>{t('login.birthDate')}</Text>
                <TouchableOpacity
                    style={[styles.input, { borderColor: theme.border, backgroundColor: theme.background, justifyContent: 'center' }]}
                    onPress={() => setShowDatePicker(true)}
                >
                    <Text style={{ color: birthDate ? theme.textPrimary : theme.textSecondary, fontSize: 16 }}>
                        {birthDate ? birthDate.toLocaleDateString() : t('login.selectDate')}
                    </Text>
                </TouchableOpacity>

                {/* Optional City */}
                <Text style={[styles.label, { color: theme.textSecondary }]}>City / राहण्याचे शहर</Text>
                <TextInput
                    style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                    placeholder="e.g. Pune, Mumbai"
                    placeholderTextColor={theme.textSecondary}
                    value={city}
                    onChangeText={setCity}
                />

                {/* Optional Profession */}
                <Text style={[styles.label, { color: theme.textSecondary }]}>Profession / व्यवसाय</Text>
                <TextInput
                    style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                    placeholder="e.g. Teacher, Engineer"
                    placeholderTextColor={theme.textSecondary}
                    value={profession}
                    onChangeText={setProfession}
                />

                {/* Submit */}
                <TouchableOpacity
                    style={[styles.button, { backgroundColor: theme.primary, opacity: loading ? 0.6 : 1 }]}
                    onPress={handleCompleteProfile}
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Register & Complete</Text>}
                </TouchableOpacity>
            </View>

            {showDatePicker && (
                <DateTimePicker
                    value={birthDate || new Date()}
                    mode="date"
                    display="default"
                    maximumDate={new Date()}
                    onChange={onDateChange}
                />
            )}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    contentContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
    card: { padding: 20, borderRadius: 12, borderWidth: 1, marginTop: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
    title: { fontSize: 26, fontWeight: 'bold', marginBottom: 5, textAlign: 'center' },
    subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 18 },
    label: { fontSize: 13, marginBottom: 5, marginTop: 12, fontWeight: '600' },
    input: { height: 50, borderWidth: 1, borderRadius: 8, paddingHorizontal: 15, fontSize: 15 },
    button: { height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 25 },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
    skipButton: { height: 50, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
    skipButtonText: { fontSize: 15 }
});
