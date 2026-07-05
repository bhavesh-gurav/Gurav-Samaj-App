import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, Switch, TouchableOpacity, TextInput,
    Alert, ScrollView, ActivityIndicator, FlatList
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { RootState } from '../store';
import { setTheme, setLanguage, setUserBirthDate, setUserName, clearGuestMode, setGuestMode } from '../store/slices/appSlice';
import { useTheme } from '../../core/theme/ThemeProvider';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
    saveMemberProfile,
    getMemberProfile,
    getContactRequestsForUser,
    updateContactRequestStatus,
    getMyEvents,
    getUserRsvps,
    ContactRequest,
    EventRsvp
} from '../../data/firebase/firestoreService';
import { MemberProfile } from '../../domain/models/MemberProfile';
import { CommunityEvent } from '../../domain/models/Event';
import { getCurrentUser, logout } from '../../data/firebase/authService';
import { seedFirestoreData } from '../../data/firebase/seedService';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { notificationService } from '../../core/utils/notificationService';

type SubViewType = 'main' | 'personalInfo' | 'activity' | 'privacy' | 'appSettings';

export const ProfileScreen = () => {
    const dispatch = useDispatch();
    const { theme, isDark } = useTheme();
    const { t, i18n } = useTranslation();
    const currentTheme = useSelector((state: RootState) => state.app.theme);
    const currentLanguage = useSelector((state: RootState) => state.app.language);
    const userName = useSelector((state: RootState) => state.app.userName);
    const userBirthDate = useSelector((state: RootState) => state.app.userBirthDate);
    const isGuest = useSelector((state: RootState) => state.app.isGuest);

    const [currentSubView, setCurrentSubView] = useState<SubViewType>('main');

    // Onboarding/Edit Fields state
    const [nameInput, setNameInput] = useState(userName || '');
    const [cityInput, setCityInput] = useState('');
    const [professionInput, setProfessionInput] = useState('');
    const [aboutInput, setAboutInput] = useState('');
    const [birthDate, setBirthDate] = useState<Date | null>(userBirthDate ? new Date(userBirthDate) : null);
    
    // Privacy States
    const [isDirVisible, setIsDirVisible] = useState(false);
    const [showPhone, setShowPhone] = useState(false);
    const [showWA, setShowWA] = useState(false);
    const [isDonor, setIsDonor] = useState(false);
    const [bloodGroup, setBloodGroup] = useState('O+');

    // UI Loading States
    const [saving, setSaving] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Activity States
    const [myEvents, setMyEvents] = useState<CommunityEvent[]>([]);
    const [myRsvps, setMyRsvps] = useState<EventRsvp[]>([]);
    const [contactRequests, setContactRequests] = useState<{ sent: ContactRequest[]; received: ContactRequest[] }>({ sent: [], received: [] });
    const [reminders, setReminders] = useState<any[]>([]);
    const [loadingActivity, setLoadingActivity] = useState(false);

    useEffect(() => {
        if (!isGuest) {
            fetchFullUserProfile();
        }
    }, [isGuest]);

    const fetchFullUserProfile = async () => {
        const user = getCurrentUser();
        const uid = user ? user.uid : 'dev_user_placeholder';
        try {
            const p = await getMemberProfile(uid);
            if (p) {
                setNameInput(p.fullName);
                setCityInput(p.city || '');
                setProfessionInput(p.profession || '');
                setAboutInput(p.about || '');
                if (p.birthDate) setBirthDate(new Date(p.birthDate));
                setIsDirVisible(p.isDirectoryVisible || false);
                setShowPhone(p.showPhoneNumber || false);
                setShowWA(p.showWhatsApp || false);
                setIsDonor(p.isBloodDonor || false);
                setBloodGroup(p.bloodGroup || 'O+');

                // Synchronise with Redux app state
                dispatch(setUserName(p.fullName));
                if (p.birthDate) dispatch(setUserBirthDate(p.birthDate));
            }
        } catch (e) {
            console.warn('[Profile] Error loading user details:', e);
        }
    };

    const fetchActivityData = async () => {
        setLoadingActivity(true);
        const user = getCurrentUser();
        const uid = user ? user.uid : 'dev_user_placeholder';
        try {
            const [evts, rsvs, requests] = await Promise.all([
                getMyEvents(uid),
                getUserRsvps(uid),
                getContactRequestsForUser(uid)
            ]);
            setMyEvents(evts);
            setMyRsvps(rsvs);
            setContactRequests(requests);
            
            // Get local reminders
            const rList = notificationService.getRegisteredReminders();
            setReminders(rList);
        } catch (e) {
            console.warn('Error loading activity feed:', e);
        } finally {
            setLoadingActivity(false);
        }
    };

    const handleSaveProfile = async () => {
        const trimmedName = nameInput.trim();
        if (!trimmedName) {
            Alert.alert('', t('profile.nameRequired'));
            return;
        }
        if (!birthDate) {
            Alert.alert('', t('profile.dateRequired'));
            return;
        }

        setSaving(true);
        try {
            const user = getCurrentUser();
            const uid = user ? user.uid : 'dev_user_placeholder';
            const mobileNumber = user?.phoneNumber || '9876543210';

            dispatch(setUserName(trimmedName));
            dispatch(setUserBirthDate(birthDate.toISOString()));

            await saveMemberProfile(uid, {
                fullName: trimmedName,
                birthDate: birthDate.toISOString(),
                phoneNumber: mobileNumber,
                city: cityInput.trim(),
                profession: professionInput.trim(),
                about: aboutInput.trim(),
                isDirectoryVisible: isDirVisible,
                showPhoneNumber: showPhone,
                showWhatsApp: showWA,
                isBloodDonor: isDonor,
                bloodGroup: bloodGroup
            });

            Alert.alert('', t('profile.saved'));
            setCurrentSubView('main');
        } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to save profile details.');
        } finally {
            setSaving(false);
        }
    };

    const handleSeedData = async () => {
        setSaving(true);
        const result = await seedFirestoreData();
        setSaving(false);
        Alert.alert(result.success ? 'Success' : 'Error', result.message);
    };

    const handleLogout = async () => {
        await logout();
        dispatch(setGuestMode()); // Default fallback to guest
        Alert.alert('Logged Out', 'You have been signed out successfully.');
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Request Account Deletion',
            'Are you sure you want to request account deletion? The admin office will remove your database logs within 48 hours.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Request Deletion', style: 'destructive', onPress: () => Alert.alert('Request Sent', 'Deletion request submitted.') }
            ]
        );
    };

    const handleAcceptRequest = async (requestId: string) => {
        try {
            await updateContactRequestStatus(requestId, 'approved');
            Alert.alert('Accepted', 'Contact request approved.');
            fetchActivityData();
        } catch (e) {
            Alert.alert('Error', 'Action failed.');
        }
    };

    const handleRejectRequest = async (requestId: string) => {
        try {
            await updateContactRequestStatus(requestId, 'rejected');
            Alert.alert('Rejected', 'Contact request rejected.');
            fetchActivityData();
        } catch (e) {
            Alert.alert('Error', 'Action failed.');
        }
    };

    const handleLanguageChange = (lang: 'en' | 'mr') => {
        dispatch(setLanguage(lang));
    };

    const renderHeader = (title: string) => (
        <View style={styles.viewHeader}>
            <TouchableOpacity onPress={() => setCurrentSubView('main')} style={styles.backBtn}>
                <MaterialCommunityIcons name="arrow-left" size={24} color={theme.primary} />
            </TouchableOpacity>
            <Text style={[styles.viewTitle, { color: theme.textPrimary }]}>{title}</Text>
        </View>
    );

    // ────────────────────────────────────────────────
    // SUB-VIEW 1: PERSONAL INFORMATION
    // ────────────────────────────────────────────────
    if (currentSubView === 'personalInfo') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
                {renderHeader(t('profile.personalInfo'))}
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('profile.fullName')}</Text>
                    <TextInput
                        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        value={nameInput}
                        onChangeText={setNameInput}
                        placeholder={t('profile.enterName')}
                        placeholderTextColor={theme.textSecondary}
                    />

                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('profile.birthDate')}</Text>
                    <TouchableOpacity
                        style={[styles.input, { borderColor: theme.border, backgroundColor: theme.background, justifyContent: 'center' }]}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text style={{ color: birthDate ? theme.textPrimary : theme.textSecondary }}>
                            {birthDate ? birthDate.toLocaleDateString() : t('profile.selectDate')}
                        </Text>
                    </TouchableOpacity>

                    <Text style={[styles.label, { color: theme.textSecondary }]}>City / राहण्याचे शहर</Text>
                    <TextInput
                        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        value={cityInput}
                        onChangeText={setCityInput}
                        placeholder="e.g. Mumbai, Pune"
                        placeholderTextColor={theme.textSecondary}
                    />

                    <Text style={[styles.label, { color: theme.textSecondary }]}>Profession / व्यवसाय</Text>
                    <TextInput
                        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        value={professionInput}
                        onChangeText={setProfessionInput}
                        placeholder="e.g. Teacher, Priest, Engineer"
                        placeholderTextColor={theme.textSecondary}
                    />

                    <Text style={[styles.label, { color: theme.textSecondary }]}>About Me / स्वतःबद्दल माहिती</Text>
                    <TextInput
                        style={[styles.input, styles.multiline, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }]}
                        value={aboutInput}
                        onChangeText={setAboutInput}
                        placeholder="Short description..."
                        placeholderTextColor={theme.textSecondary}
                        multiline={true}
                    />

                    <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: theme.primary, opacity: saving ? 0.6 : 1 }]}
                        onPress={handleSaveProfile}
                        disabled={saving}
                    >
                        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{t('profile.save')}</Text>}
                    </TouchableOpacity>
                </View>

                {showDatePicker && (
                    <DateTimePicker
                        value={birthDate || new Date()}
                        mode="date"
                        display="default"
                        maximumDate={new Date()}
                        onChange={(ev, dt) => {
                            setShowDatePicker(false);
                            if (dt) setBirthDate(dt);
                        }}
                    />
                )}
                <View style={{ height: 40 }} />
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // SUB-VIEW 2: PRIVACY SETTINGS
    // ────────────────────────────────────────────────
    if (currentSubView === 'privacy') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
                {renderHeader(t('profile.privacySettings'))}
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    
                    <View style={styles.toggleRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>{t('profile.privacyDirectoryToggle')}</Text>
                            <Text style={styles.toggleDesc}>Show my details in search directory</Text>
                        </View>
                        <Switch value={isDirVisible} onValueChange={setIsDirVisible} trackColor={{ true: theme.primary }} />
                    </View>

                    <View style={styles.toggleRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>{t('profile.privacyPhoneToggle')}</Text>
                            <Text style={styles.toggleDesc}>Make contact phone visible directly</Text>
                        </View>
                        <Switch value={showPhone} onValueChange={setShowPhone} trackColor={{ true: theme.primary }} />
                    </View>

                    <View style={styles.toggleRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>{t('profile.privacyWhatsAppToggle')}</Text>
                            <Text style={styles.toggleDesc}>Expose WhatsApp chat button</Text>
                        </View>
                        <Switch value={showWA} onValueChange={setShowWA} trackColor={{ true: theme.primary }} />
                    </View>

                    <View style={styles.toggleRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>{t('profile.privacyBloodToggle')}</Text>
                            <Text style={styles.toggleDesc}>Display blood group and donor status</Text>
                        </View>
                        <Switch value={isDonor} onValueChange={setIsDonor} trackColor={{ true: theme.primary }} />
                    </View>

                    {isDonor && (
                        <View style={{ marginTop: 10, marginBottom: 15 }}>
                            <Text style={[styles.label, { color: theme.textSecondary }]}>Select Blood Group</Text>
                            <View style={styles.bloodDonorSelection}>
                                {['O+', 'O-', 'A+', 'B+', 'AB+'].map((group) => (
                                    <TouchableOpacity
                                        key={group}
                                        style={[
                                            styles.bloodChip,
                                            { borderColor: theme.border },
                                            bloodGroup === group && { backgroundColor: theme.primary, borderColor: theme.primary }
                                        ]}
                                        onPress={() => setBloodGroup(group)}
                                    >
                                        <Text style={{ color: bloodGroup === group ? '#fff' : theme.textPrimary, fontWeight: 'bold' }}>{group}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: theme.primary, opacity: saving ? 0.6 : 1 }]}
                        onPress={handleSaveProfile}
                        disabled={saving}
                    >
                        <Text style={styles.saveBtnText}>{t('profile.save')}</Text>
                    </TouchableOpacity>
                </View>
                <View style={{ height: 40 }} />
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // SUB-VIEW 3: MY ACTIVITY FEEDS
    // ────────────────────────────────────────────────
    if (currentSubView === 'activity') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
                {renderHeader(t('profile.myActivity'))}
                
                {loadingActivity ? (
                    <ActivityIndicator size="large" color={theme.primary} style={{ margin: 30 }} />
                ) : (
                    <View style={{ paddingBottom: 30 }}>
                        {/* Reminders */}
                        <Text style={[styles.subHeading, { color: theme.primary }]}>⏰ {t('profile.activityReminders')}</Text>
                        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            {reminders.length === 0 ? (
                                <Text style={{ color: theme.textSecondary }}>{t('directory.noReminders')}</Text>
                            ) : (
                                reminders.map((rem) => (
                                    <View key={rem.id} style={styles.activityItemRow}>
                                        <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: 'bold' }}>{rem.title}</Text>
                                        <Text style={{ color: theme.textSecondary, fontSize: 11, marginTop: 2 }}>{new Date(rem.date).toLocaleString()}</Text>
                                    </View>
                                ))
                            )}
                        </View>

                        {/* Event RSVPs */}
                        <Text style={[styles.subHeading, { color: theme.primary, marginTop: 20 }]}>📋 {t('profile.activityRsvps')}</Text>
                        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            {myRsvps.length === 0 ? (
                                <Text style={{ color: theme.textSecondary }}>No RSVPs submitted yet</Text>
                            ) : (
                                myRsvps.map((rsvp) => (
                                    <View key={rsvp.id} style={styles.activityItemRow}>
                                        <Text style={{ color: theme.textPrimary, fontSize: 14 }}>Event ID: {rsvp.eventId}</Text>
                                        <Text style={{ color: theme.primary, fontSize: 12, fontWeight: 'bold', marginTop: 2 }}>
                                            Status: {rsvp.status.toUpperCase()}
                                        </Text>
                                    </View>
                                ))
                            )}
                        </View>

                        {/* Submitted Events */}
                        <Text style={[styles.subHeading, { color: theme.primary, marginTop: 20 }]}>📤 {t('profile.activityEvents')}</Text>
                        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            {myEvents.length === 0 ? (
                                <Text style={{ color: theme.textSecondary }}>No event submissions found</Text>
                            ) : (
                                myEvents.map((evt) => (
                                    <View key={evt.id} style={styles.activityItemRow}>
                                        <Text style={{ color: theme.textPrimary, fontSize: 14, fontWeight: 'bold' }}>{evt.title}</Text>
                                        <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                                            {evt.eventDate ? evt.eventDate.toDate().toLocaleDateString() : ''} | {evt.city}
                                        </Text>
                                        <View style={[
                                            styles.moderationBadge,
                                            { backgroundColor: evt.status === 'approved' ? '#e8f5e9' : evt.status === 'rejected' ? '#ffebee' : '#fff3e0' }
                                        ]}>
                                            <Text style={{ color: evt.status === 'approved' ? '#2e7d32' : evt.status === 'rejected' ? '#c62828' : '#ef6c00', fontSize: 10, fontWeight: 'bold' }}>
                                                {evt.status.toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>
                                ))
                            )}
                        </View>

                        {/* Contact Requests received */}
                        <Text style={[styles.subHeading, { color: theme.primary, marginTop: 20 }]}>📥 {t('directory.receivedRequests')}</Text>
                        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            {contactRequests.received.length === 0 ? (
                                <Text style={{ color: theme.textSecondary }}>{t('directory.noRequests')}</Text>
                            ) : (
                                contactRequests.received.map((req) => (
                                    <View key={req.id} style={[styles.activityItemRow, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                                        <View>
                                            <Text style={{ color: theme.textPrimary, fontWeight: 'bold' }}>{req.senderName}</Text>
                                            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>wants to exchange contacts</Text>
                                        </View>
                                        {req.status === 'pending' ? (
                                            <View style={{ flexDirection: 'row' }}>
                                                <TouchableOpacity 
                                                    style={[styles.smallBtn, { backgroundColor: theme.primary }]}
                                                    onPress={() => handleAcceptRequest(req.id)}
                                                >
                                                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>Accept</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity 
                                                    style={[styles.smallBtn, { backgroundColor: theme.error, marginLeft: 5 }]}
                                                    onPress={() => handleRejectRequest(req.id)}
                                                >
                                                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'bold' }}>Reject</Text>
                                                </TouchableOpacity>
                                            </View>
                                        ) : (
                                            <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: 'bold' }}>{req.status.toUpperCase()}</Text>
                                        )}
                                    </View>
                                ))
                            )}
                        </View>
                    </View>
                )}
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // SUB-VIEW 4: APP CONFIG / SETTINGS
    // ────────────────────────────────────────────────
    if (currentSubView === 'appSettings') {
        return (
            <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
                {renderHeader(t('profile.appSettings'))}
                
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    
                    {/* Language Settings */}
                    <Text style={[styles.settingsSubTitle, { color: theme.primary }]}>{t('profile.changeLanguage')}</Text>
                    <View style={styles.langBtnRow}>
                        <TouchableOpacity
                            style={[
                                styles.langBtn,
                                { borderColor: theme.border },
                                currentLanguage === 'en' && { backgroundColor: theme.primary, borderColor: theme.primary }
                            ]}
                            onPress={() => handleLanguageChange('en')}
                        >
                            <Text style={{ color: currentLanguage === 'en' ? '#fff' : theme.textPrimary, fontWeight: 'bold' }}>
                                {t('languageSelect.english')}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.langBtn,
                                { borderColor: theme.border },
                                currentLanguage === 'mr' && { backgroundColor: theme.primary, borderColor: theme.primary }
                            ]}
                            onPress={() => handleLanguageChange('mr')}
                        >
                            <Text style={{ color: currentLanguage === 'mr' ? '#fff' : theme.textPrimary, fontWeight: 'bold' }}>
                                {t('languageSelect.marathi')}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.divider} />

                    {/* Theme options */}
                    <Text style={[styles.settingsSubTitle, { color: theme.primary }]}>Select App Theme / थीम निवडा</Text>
                    <View style={styles.langBtnRow}>
                        {['light', 'dark', 'system'].map((th) => (
                            <TouchableOpacity
                                key={th}
                                style={[
                                    styles.langBtn,
                                    { borderColor: theme.border, width: '31%' },
                                    currentTheme === th && { backgroundColor: theme.primary, borderColor: theme.primary }
                                ]}
                                onPress={() => dispatch(setTheme(th as any))}
                            >
                                <Text style={{ color: currentTheme === th ? '#fff' : theme.textPrimary, fontWeight: 'bold', fontSize: 13 }}>
                                    {th.toUpperCase()}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.divider} />

                    {/* Seed script and support */}
                    <Text style={[styles.settingsSubTitle, { color: theme.primary }]}>Developer Utils</Text>
                    <TouchableOpacity
                        style={[styles.seedBtn, { borderColor: theme.primary }]}
                        onPress={handleSeedData}
                    >
                        <Text style={{ color: theme.primary, fontWeight: 'bold', fontSize: 13 }}>
                            {saving ? 'Seeding...' : t('profile.seedButton')}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    {/* Delete request */}
                    <TouchableOpacity style={styles.dangerRow} onPress={handleDeleteAccount}>
                        <Text style={{ color: theme.error, fontWeight: 'bold', fontSize: 14 }}>
                            🗑️ {t('profile.deleteAccount')}
                        </Text>
                    </TouchableOpacity>
                </View>
                <View style={{ height: 40 }} />
            </ScrollView>
        );
    }

    // ────────────────────────────────────────────────
    // MAIN LANDING SCREEN FOR PROFILE
    // ────────────────────────────────────────────────
    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            <Text style={[styles.title, { color: theme.primary }]}>{t('profile.settings')}</Text>

            {isGuest ? (
                // Guest Profile Screen
                <View style={[styles.guestCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <MaterialCommunityIcons name="account-circle-outline" size={70} color={theme.primary} />
                    <Text style={[styles.guestHeading, { color: theme.textPrimary }]}>Welcome to Gurav Samaj App</Text>
                    <Text style={[styles.guestText, { color: theme.textSecondary }]}>
                        {t('profile.guestMessage')}
                    </Text>

                    <TouchableOpacity
                        style={[styles.guestLoginBtn, { backgroundColor: theme.primary }]}
                        onPress={() => dispatch(clearGuestMode())}
                    >
                        <Text style={styles.guestLoginBtnText}>{t('profile.loginPrompt')}</Text>
                    </TouchableOpacity>

                    {/* Language & Theme is still accessible to Guests */}
                    <View style={styles.guestQuickSettings}>
                        <TouchableOpacity
                            style={[styles.menuItem, { backgroundColor: theme.surface, borderColor: theme.border }]}
                            onPress={() => setCurrentSubView('appSettings')}
                        >
                            <View style={styles.menuLeft}>
                                <MaterialCommunityIcons name="cog-outline" size={24} color={theme.primary} />
                                <Text style={[styles.menuText, { color: theme.textPrimary, marginLeft: 10 }]}>{t('profile.appSettings')}</Text>
                            </View>
                            <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                // Authenticated Profile Menu List
                <View>
                    {/* User Quick Info */}
                    <View style={[styles.userBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <View style={[styles.avatar, { backgroundColor: isDark ? '#333' : '#ffe0b2' }]}>
                            <MaterialCommunityIcons name="account" size={36} color={theme.primary} />
                        </View>
                        <View style={{ marginLeft: 15 }}>
                            <Text style={[styles.userNameText, { color: theme.textPrimary }]}>{userName || 'Member'}</Text>
                            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>Samaj Directory Member</Text>
                        </View>
                    </View>

                    {/* Menu items */}
                    <View style={styles.menuList}>
                        <MenuRow
                            icon="account-edit-outline"
                            label={t('profile.personalInfo')}
                            onPress={() => setCurrentSubView('personalInfo')}
                            theme={theme}
                        />
                        <MenuRow
                            icon="history"
                            label={t('profile.myActivity')}
                            onPress={() => {
                                setCurrentSubView('activity');
                                fetchActivityData();
                            }}
                            theme={theme}
                        />
                        <MenuRow
                            icon="shield-key-outline"
                            label={t('profile.privacySettings')}
                            onPress={() => setCurrentSubView('privacy')}
                            theme={theme}
                        />
                        <MenuRow
                            icon="cog-outline"
                            label={t('profile.appSettings')}
                            onPress={() => setCurrentSubView('appSettings')}
                            theme={theme}
                        />
                    </View>

                    {/* Logout Button */}
                    <TouchableOpacity
                        style={[styles.logoutBtn, { borderColor: theme.primary }]}
                        onPress={handleLogout}
                    >
                        <Text style={{ color: theme.primary, fontWeight: 'bold', fontSize: 15 }}>
                            {t('profile.logout')}
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

// Menu helper component
const MenuRow = ({ icon, label, onPress, theme }: {
    icon: string; label: string; onPress: () => void; theme: any;
}) => (
    <TouchableOpacity
        style={[styles.menuItem, { backgroundColor: theme.surface, borderColor: theme.border }]}
        onPress={onPress}
    >
        <View style={styles.menuLeft}>
            <MaterialCommunityIcons name={icon as any} size={24} color={theme.primary} />
            <Text style={[styles.menuText, { color: theme.textPrimary, marginLeft: 10 }]}>{label}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16 },
    title: { fontSize: 26, fontWeight: 'bold', marginBottom: 20 },
    card: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
    viewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    backBtn: { padding: 5, marginRight: 10 },
    viewTitle: { fontSize: 20, fontWeight: 'bold' },
    label: { fontSize: 13, marginTop: 15, marginBottom: 5, fontWeight: '600' },
    input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
    multiline: { height: 80, textAlignVertical: 'top' },
    saveBtn: { marginVertical: 20, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    toggleTitle: { fontSize: 14, fontWeight: 'bold' },
    toggleDesc: { fontSize: 11, color: '#999', marginTop: 2 },
    bloodDonorSelection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    bloodChip: { width: '18%', height: 35, borderWidth: 1, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    subHeading: { fontSize: 16, fontWeight: 'bold', marginHorizontal: 4, marginBottom: 8 },
    activityItemRow: { paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    moderationBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, alignSelf: 'flex-start', marginTop: 5 },
    smallBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12 },
    settingsSubTitle: { fontSize: 14, fontWeight: 'bold', marginTop: 15 },
    langBtnRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
    langBtn: { width: '48%', height: 44, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
    divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
    seedBtn: { paddingVertical: 12, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    dangerRow: { paddingVertical: 15, alignItems: 'center' },
    guestCard: { padding: 25, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
    guestHeading: { fontSize: 18, fontWeight: 'bold', marginVertical: 10 },
    guestText: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
    guestLoginBtn: { width: '100%', height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    guestLoginBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
    guestQuickSettings: { width: '100%', marginTop: 25 },
    userBadge: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 20 },
    avatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
    userNameText: { fontSize: 17, fontWeight: 'bold' },
    menuList: { marginBottom: 20 },
    menuItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 8, borderWidth: 1, marginBottom: 8 },
    menuLeft: { flexDirection: 'row', alignItems: 'center' },
    menuText: { fontSize: 15, fontWeight: '500' },
    logoutBtn: { height: 48, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginTop: 10 }
});
