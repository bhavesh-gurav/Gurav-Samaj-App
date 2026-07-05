import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Dimensions, Alert, Modal
} from 'react-native';
import * as Location from 'expo-location';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../core/theme/ThemeProvider';
import { calculatePanchang, PanchangInfo } from '../../core/utils/panchang';
import { translatePanchangField } from '../../core/utils/panchangTranslations';
import { INDIAN_NATIONAL_HOLIDAYS } from '../../core/constants/nationalHolidays';
import {
    getApprovedAnnouncements,
    getApprovedUpcomingEvents,
    getTodaysBirthdays,
    getAdminContactInfo,
    CommunityAnnouncement,
    CommunityEvent,
    AdminContactInfo
} from '../../data/firebase/firestoreService';
import { MemberProfile } from '../../domain/models/MemberProfile';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const FALLBACK_LAT = 19.0760;
const FALLBACK_LON = 72.8777;

export const HomeScreen = () => {
    const { theme, isDark } = useTheme();
    const { t, i18n } = useTranslation();
    const navigation = useNavigation<NavigationProp<any>>();
    const lng = i18n.language;

    const userName = useSelector((state: RootState) => state.app.userName);
    const isGuest = useSelector((state: RootState) => state.app.isGuest);

    const [loading, setLoading] = useState(true);
    const [userLat, setUserLat] = useState(FALLBACK_LAT);
    const [userLon, setUserLon] = useState(FALLBACK_LON);
    const [locationName, setLocationName] = useState('');
    const [isLocationFallback, setIsLocationFallback] = useState(false);

    // Dynamic data states
    const [panchang, setPanchang] = useState<PanchangInfo | null>(null);
    const [upcomingFestival, setUpcomingFestival] = useState<any>(null);
    const [latestAnnouncement, setLatestAnnouncement] = useState<CommunityAnnouncement | null>(null);
    const [upcomingEvent, setUpcomingEvent] = useState<CommunityEvent | null>(null);
    const [todaysBirthdays, setTodaysBirthdays] = useState<MemberProfile[]>([]);
    
    // Help Admin Modal
    const [adminModalVisible, setAdminModalVisible] = useState(false);
    const [adminInfo, setAdminInfo] = useState<AdminContactInfo | null>(null);

    const today = new Date();

    useEffect(() => {
        const fetchHomeData = async () => {
            setLoading(true);
            
            // 1. Geolocation Fetching
            let lat = FALLBACK_LAT;
            let lon = FALLBACK_LON;
            let locName = t('calendar.fallbackLocation');
            let fallbackFlag = true;

            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    const location = await Location.getCurrentPositionAsync({});
                    lat = location.coords.latitude;
                    lon = location.coords.longitude;
                    setUserLat(lat);
                    setUserLon(lon);
                    
                    const geocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
                    if (geocode && geocode.length > 0) {
                        locName = geocode[0].city || t('calendar.detectedLocation');
                        fallbackFlag = false;
                    }
                }
            } catch (e) {
                console.warn('Geolocation Error on Home', e);
            }
            
            setLocationName(locName);
            setIsLocationFallback(fallbackFlag);

            // 2. Calculations (Panchang)
            const calcPanchang = calculatePanchang(today, lat, lon);
            setPanchang(calcPanchang);

            // 3. Find Next Upcoming Festival from holidays list
            const currentYear = today.getFullYear();
            let nextFest: any = null;
            let minDiff = Infinity;

            for (const hol of INDIAN_NATIONAL_HOLIDAYS) {
                const festDate = new Date(currentYear, hol.month, hol.day);
                // If it already passed this year, look at next year
                if (festDate < today) {
                    festDate.setFullYear(currentYear + 1);
                }
                const diffTime = festDate.getTime() - today.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays < minDiff) {
                    minDiff = diffDays;
                    nextFest = {
                        name: hol.name,
                        date: festDate,
                        daysRemaining: diffDays,
                        description: t('holidays.holiday')
                    };
                }
            }
            setUpcomingFestival(nextFest);

            // 4. Fetch Firestore Records
            try {
                const [announcements, events, birthdays, admin] = await Promise.all([
                    getApprovedAnnouncements(),
                    getApprovedUpcomingEvents(),
                    getTodaysBirthdays(),
                    getAdminContactInfo()
                ]);

                // Latest pinned announcement
                const pinned = announcements.find(a => a.isPinned) || announcements[0];
                if (pinned) setLatestAnnouncement(pinned);

                // Nearest upcoming event
                if (events.length > 0) setUpcomingEvent(events[0]);

                setTodaysBirthdays(birthdays);
                setAdminInfo(admin);
            } catch (err) {
                console.error('[Home] Firestore fetch failed:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchHomeData();
    }, [lng, t]);

    const tr = (val: string): string => translatePanchangField(val, lng);

    const getFormattedGregorianDate = () => {
        return today.toLocaleDateString(lng === 'mr' ? 'mr-IN' : 'en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <View style={[styles.centeredContainer, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={{ color: theme.textSecondary, marginTop: 10 }}>{t('calendar.loading')}</Text>
            </View>
        );
    }

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Header Greeting & Dates */}
            <View style={[styles.header, { backgroundColor: isDark ? '#1E1E1E' : '#E65100' }]}>
                <Text style={styles.greetingText}>
                    {isGuest || !userName
                        ? t('home.greetingGuest')
                        : t('home.greetingUser', { name: userName })}
                </Text>
                <Text style={styles.dateText}>{getFormattedGregorianDate()}</Text>
                
                {panchang && (
                    <Text style={styles.hinduDateText}>
                        {tr(panchang.hinduMonth)} • {tr(panchang.paksha)} • {tr(panchang.tithi)}
                    </Text>
                )}
            </View>

            {/* Quick Actions Panel */}
            <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.primary }]}>⚡ {t('home.quickActions')}</Text>
            </View>
            <View style={styles.quickActionsGrid}>
                <TouchableOpacity 
                    style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                    onPress={() => navigation.navigate('CalendarTab')}
                >
                    <MaterialCommunityIcons name="calendar-month" size={32} color={theme.primary} />
                    <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('home.viewCalendar')}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                    onPress={() => navigation.navigate('CommunityTab')}
                >
                    <MaterialCommunityIcons name="bullhorn-outline" size={32} color={theme.primary} />
                    <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('home.events')}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                    onPress={() => navigation.navigate('DirectoryTab')}
                >
                    <MaterialCommunityIcons name="card-account-details-outline" size={32} color={theme.primary} />
                    <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('home.directory')}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
                    onPress={() => setAdminModalVisible(true)}
                >
                    <MaterialCommunityIcons name="help-circle-outline" size={32} color={theme.primary} />
                    <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('home.helpAdmin')}</Text>
                </TouchableOpacity>
            </View>

            {/* Today's Panchang Summary */}
            {panchang && (
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.cardTitle, { color: theme.primary }]}>🌅 {t('home.todayPanchang')}</Text>
                        <Text style={styles.locationTag}>
                            📍 {locationName} {isLocationFallback && `(${t('calendar.fallbackLocation')})`}
                        </Text>
                    </View>

                    <View style={styles.panchangGrid}>
                        <View style={styles.panchangItem}>
                            <Text style={[styles.panchangLabel, { color: theme.textSecondary }]}>{t('detail.tithi')}</Text>
                            <Text style={[styles.panchangValue, { color: theme.textPrimary }]}>{tr(panchang.tithi)}</Text>
                        </View>
                        <View style={styles.panchangItem}>
                            <Text style={[styles.panchangLabel, { color: theme.textSecondary }]}>{t('detail.nakshatra')}</Text>
                            <Text style={[styles.panchangValue, { color: theme.textPrimary }]}>{tr(panchang.nakshatra)}</Text>
                        </View>
                        <View style={styles.panchangItem}>
                            <Text style={[styles.panchangLabel, { color: theme.textSecondary }]}>{t('dayDetail.sunrise')}</Text>
                            <Text style={[styles.panchangValue, { color: theme.textPrimary }]}>{panchang.sunrise}</Text>
                        </View>
                        <View style={styles.panchangItem}>
                            <Text style={[styles.panchangLabel, { color: theme.textSecondary }]}>{t('dayDetail.sunset')}</Text>
                            <Text style={[styles.panchangValue, { color: theme.textPrimary }]}>{panchang.sunset}</Text>
                        </View>
                    </View>

                    <View style={styles.divider} />
                    
                    <View style={styles.panchangTimes}>
                        <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                            ⚠️ **{t('dayDetail.rahuKaal')}:** {panchang.rahuKaal}
                        </Text>
                        <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
                            ✨ **{t('dayDetail.abhijitMuhurat')}:** {panchang.abhijitMuhurat}
                        </Text>
                    </View>

                    <TouchableOpacity 
                        style={[styles.cardActionBtn, { borderTopColor: theme.border }]}
                        onPress={() => {
                            const isoString = today.toISOString().split('T')[0];
                            navigation.navigate('DayDetail', { isoDate: isoString });
                        }}
                    >
                        <Text style={[styles.cardActionText, { color: theme.primary }]}>{t('home.viewFullPanchang')} →</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Upcoming Festival */}
            {upcomingFestival && (
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.primary, marginBottom: 10 }]}>🎉 {t('home.upcomingFestival')}</Text>
                    <View style={styles.festivalContent}>
                        <View>
                            <Text style={[styles.festivalName, { color: theme.textPrimary }]}>{upcomingFestival.name}</Text>
                            <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
                                📅 {upcomingFestival.date.toLocaleDateString(lng === 'mr' ? 'mr-IN' : 'en-IN')}
                            </Text>
                        </View>
                        <View style={[styles.countdownBadge, { backgroundColor: theme.primary }]}>
                            <Text style={styles.countdownText}>
                                {upcomingFestival.daysRemaining === 0 
                                    ? t('home.today') 
                                    : upcomingFestival.daysRemaining === 1 
                                    ? t('home.tomorrow') 
                                    : t('home.daysRemaining', { days: upcomingFestival.daysRemaining })}
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity 
                        style={[styles.cardActionBtn, { borderTopColor: theme.border, marginTop: 12 }]}
                        onPress={() => navigation.navigate('FestivalDetail', {
                            festivalName: upcomingFestival.name,
                            dateStr: upcomingFestival.date.toISOString().split('T')[0]
                        })}
                    >
                        <Text style={[styles.cardActionText, { color: theme.primary }]}>{t('home.viewDetails')} →</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Pinned/Important Announcement */}
            {latestAnnouncement && (
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.cardTitle, { color: theme.primary }]}>📌 {t('home.pinnedAnnouncement')}</Text>
                        <View style={[styles.categoryBadge, { backgroundColor: '#ffebee' }]}>
                            <Text style={{ color: '#d32f2f', fontSize: 10, fontWeight: 'bold' }}>{latestAnnouncement.category}</Text>
                        </View>
                    </View>
                    <Text style={[styles.announcementTitle, { color: theme.textPrimary }]}>{latestAnnouncement.title}</Text>
                    <Text style={[styles.announcementDesc, { color: theme.textSecondary }]} numberOfLines={3}>
                        {latestAnnouncement.description}
                    </Text>
                    <TouchableOpacity 
                        style={[styles.cardActionBtn, { borderTopColor: theme.border, marginTop: 10 }]}
                        onPress={() => navigation.navigate('CommunityTab')}
                    >
                        <Text style={[styles.cardActionText, { color: theme.primary }]}>{t('home.readMore')} →</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Upcoming Community Event */}
            {upcomingEvent && (
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.primary, marginBottom: 10 }]}>📅 {t('home.upcomingEvent')}</Text>
                    <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{upcomingEvent.title}</Text>
                    
                    <View style={styles.eventDetailsRow}>
                        <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                            📅 {upcomingEvent.eventDate ? upcomingEvent.eventDate.toDate().toLocaleDateString() : ''} | ⏰ {upcomingEvent.startTime}
                        </Text>
                    </View>
                    <View style={styles.eventDetailsRow}>
                        <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                            📍 {upcomingEvent.address}, {upcomingEvent.city}
                        </Text>
                    </View>

                    <TouchableOpacity 
                        style={[styles.cardActionBtn, { borderTopColor: theme.border, marginTop: 12 }]}
                        onPress={() => navigation.navigate('EventDetail', { eventId: upcomingEvent.id })}
                    >
                        <Text style={[styles.cardActionText, { color: theme.primary }]}>{t('home.viewEvent')} →</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Today in Samaj (Birthdays) */}
            {todaysBirthdays.length > 0 && (
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, backgroundColor: isDark ? '#2e1c0c' : '#fff8e1' }]}>
                    <Text style={[styles.cardTitle, { color: '#E65100', marginBottom: 10 }]}>🎂 {t('home.todayInSamaj')}</Text>
                    <View style={styles.birthdaySlider}>
                        <MaterialCommunityIcons name="cake-variant" size={32} color="#E65100" style={{ marginRight: 15 }} />
                        <View style={{ flex: 1 }}>
                            {todaysBirthdays.map((item, idx) => (
                                <Text key={item.uid} style={[styles.birthdayName, { color: theme.textPrimary }]}>
                                    🎉 {item.fullName} {idx < todaysBirthdays.length - 1 ? '\n' : ''}
                                </Text>
                            ))}
                        </View>
                    </View>
                </View>
            )}

            <View style={{ height: 40 }} />

            {/* Help / Support Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={adminModalVisible}
                onRequestClose={() => setAdminModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.modalTitle, { color: theme.primary }]}>ℹ️ {t('home.adminContactTitle')}</Text>
                        
                        {adminInfo ? (
                            <ScrollView style={{ width: '100%', maxHeight: 300, marginVertical: 15 }}>
                                <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>{t('home.organization')}:</Text>
                                <Text style={[styles.modalValue, { color: theme.textPrimary, marginBottom: 12 }]}>{adminInfo.aboutUs}</Text>
                                
                                <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>✉️ Email:</Text>
                                <Text style={[styles.modalValue, { color: theme.textPrimary, marginBottom: 12 }]}>{adminInfo.helpEmail}</Text>
                                
                                <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>📞 Phone:</Text>
                                <Text style={[styles.modalValue, { color: theme.textPrimary, marginBottom: 12 }]}>{adminInfo.helpPhone}</Text>
                                
                                <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>📍 Office Address:</Text>
                                <Text style={[styles.modalValue, { color: theme.textPrimary }]}>{adminInfo.address}</Text>
                            </ScrollView>
                        ) : (
                            <ActivityIndicator size="small" color={theme.primary} style={{ margin: 20 }} />
                        )}

                        <TouchableOpacity 
                            style={[styles.modalCloseBtn, { backgroundColor: theme.primary }]}
                            onPress={() => setAdminModalVisible(false)}
                        >
                            <Text style={styles.modalCloseBtnText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centeredContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        paddingVertical: 24, paddingHorizontal: 20,
        borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1, shadowRadius: 5, elevation: 4,
    },
    greetingText: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    dateText: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 4 },
    hinduDateText: { fontSize: 13, color: '#fff', fontWeight: 'bold', marginTop: 8 },
    sectionHeader: { paddingHorizontal: 16, marginTop: 20, marginBottom: 10 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold' },
    quickActionsGrid: {
        flexDirection: 'row', flexWrap: 'wrap',
        justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 15
    },
    actionButton: {
        width: '48%', height: 95, borderRadius: 12, borderWidth: 1,
        justifyContent: 'center', alignItems: 'center', marginBottom: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 2, elevation: 1
    },
    actionText: { fontSize: 13, fontWeight: 'bold', marginTop: 8, textAlign: 'center' },
    card: {
        marginHorizontal: 16, marginBottom: 16, padding: 16,
        borderRadius: 12, borderWidth: 1,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    cardTitle: { fontSize: 16, fontWeight: 'bold' },
    locationTag: { fontSize: 11, color: '#e65100', fontWeight: '600' },
    panchangGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 6 },
    panchangItem: { width: '48%', marginBottom: 10 },
    panchangLabel: { fontSize: 11 },
    panchangValue: { fontSize: 14, fontWeight: 'bold', marginTop: 2 },
    divider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
    panchangTimes: { paddingVertical: 4 },
    cardActionBtn: { paddingVertical: 12, alignItems: 'center', borderTopWidth: 0.5, marginTop: 8 },
    cardActionText: { fontSize: 14, fontWeight: 'bold' },
    festivalContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    festivalName: { fontSize: 18, fontWeight: 'bold' },
    countdownBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 15 },
    countdownText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
    categoryBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    announcementTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 4 },
    announcementDesc: { fontSize: 13, marginTop: 4, lineHeight: 18 },
    eventTitle: { fontSize: 16, fontWeight: 'bold' },
    eventDetailsRow: { marginTop: 4 },
    birthdaySlider: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
    birthdayName: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '85%', padding: 20, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
    modalLabel: { fontSize: 12, fontWeight: 'bold', marginTop: 8 },
    modalValue: { fontSize: 14, marginTop: 2, textAlign: 'center', lineHeight: 20 },
    modalCloseBtn: { paddingVertical: 12, paddingHorizontal: 30, borderRadius: 20, marginTop: 15 },
    modalCloseBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 }
});
