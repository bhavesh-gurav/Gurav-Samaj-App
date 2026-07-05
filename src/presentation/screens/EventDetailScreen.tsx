import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Image, Linking, Alert, Dimensions, Share
} from 'react-native';
import { useRoute, RouteProp, useNavigation, NavigationProp } from '@react-navigation/native';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import {
    getEventRsvps,
    submitEventRsvp,
    reportContent,
    EventRsvp,
    mapDocumentToCommunityEvent
} from '../../data/firebase/firestoreService';
import { CommunityEvent } from '../../domain/models/Event';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../data/firebase/config';
import { notificationService } from '../../core/utils/notificationService';
import { getCurrentUser } from '../../data/firebase/authService';

type ParamList = {
    EventDetail: {
        eventId: string;
    };
};

export const EventDetailScreen = () => {
    const route = useRoute<RouteProp<ParamList, 'EventDetail'>>();
    const navigation = useNavigation<NavigationProp<any>>();
    const { theme, isDark } = useTheme();
    const { t } = useTranslation();
    const { eventId } = route.params;

    const currentUser = getCurrentUser();
    const currentUserId = currentUser ? currentUser.uid : null;
    const userName = useSelector((state: RootState) => state.app.userName) || 'Samaj Member';
    const isGuest = useSelector((state: RootState) => state.app.isGuest);

    const [loading, setLoading] = useState(true);
    const [event, setEvent] = useState<CommunityEvent | null>(null);
    const [rsvps, setRsvps] = useState<EventRsvp[]>([]);
    const [userRsvpStatus, setUserRsvpStatus] = useState<string | null>(null);

    const fetchDetails = useCallback(async () => {
        setLoading(true);
        try {
            // Get event document
            const docRef = doc(db, 'events', eventId);
            const snap = await getDoc(docRef);
            if (snap.exists()) {
                const data = mapDocumentToCommunityEvent(snap.id, snap.data());
                setEvent(data);

                // Fetch RSVPs
                const rlist = await getEventRsvps(eventId);
                setRsvps(rlist);

                // Check current user RSVP
                if (currentUserId) {
                    const match = rlist.find(r => r.userId === currentUserId || r.id.endsWith(currentUserId));
                    if (match) setUserRsvpStatus(match.status);
                }
            } else {
                Alert.alert('Error', 'Event not found.');
                navigation.goBack();
            }
        } catch (e) {
            console.error('[EventDetail] Fetch error:', e);
            Alert.alert('Error', 'Failed to load event details.');
        } finally {
            setLoading(false);
        }
    }, [eventId, currentUserId, navigation]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const handleRSVP = async (status: 'going' | 'interested' | 'cannot_attend') => {
        if (isGuest) {
            Alert.alert('', t('profile.guestMessage'));
            return;
        }

        try {
            const uid = currentUserId || 'dev_user_placeholder';
            await submitEventRsvp(eventId, uid, userName, status);
            setUserRsvpStatus(status);
            
            // Refresh RSVP list
            const rlist = await getEventRsvps(eventId);
            setRsvps(rlist);

            Alert.alert('Success', 'RSVP submitted!');
        } catch (e) {
            Alert.alert('Error', 'Failed to submit RSVP.');
        }
    };

    const handleOpenMap = () => {
        if (!event) return;
        const fullQuery = `${event.address}, ${event.city}`;
        const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullQuery)}`;
        Linking.openURL(mapUrl).catch(() => {
            Alert.alert('Error', 'Could not open Google Maps.');
        });
    };

    const handleReport = () => {
        if (isGuest) {
            Alert.alert('', t('profile.guestMessage'));
            return;
        }

        Alert.prompt(
            t('event.reportEvent'),
            'Please state the reason for reporting this event:',
            async (text) => {
                if (text && text.trim()) {
                    try {
                        const uid = currentUserId || 'dev_user_placeholder';
                        await reportContent(uid, 'event', eventId, text.trim());
                        Alert.alert('Thank you', 'The event has been reported and will be reviewed by administrators.');
                    } catch (e) {
                        Alert.alert('Error', 'Could not file report.');
                    }
                }
            }
        );
    };

    const handleAddToReminders = async () => {
        if (!event) return;

        // Scheduled 1 hour before event start time
        const eventTime = event.eventDate ? event.eventDate.toDate() : new Date();
        eventTime.setHours(9, 0, 0, 0); // Auspicious time alert at 9:00 AM on event day

        await notificationService.scheduleReminder({
            id: `event_${event.id}`,
            title: `Upcoming Event: ${event.title}`,
            body: `Starting at ${event.startTime} in ${event.city}`,
            date: eventTime
        });
    };

    const handleShare = async () => {
        if (!event) return;
        const dateStr = event.eventDate ? event.eventDate.toDate().toLocaleDateString() : '';
        try {
            await Share.share({
                message: `*Gurav Samaj Event Alert*\n\nEvent: ${event.title}\nDate: ${dateStr}\nTime: ${event.startTime}\nVenue: ${event.address}, ${event.city}\n\nJoin using Gurav Samaj Mobile App!`
            });
        } catch (e) {
            console.warn(e);
        }
    };

    if (loading || !event) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    const countGoing = rsvps.filter(r => r.status === 'going').length;
    const countInterested = rsvps.filter(r => r.status === 'interested').length;

    // Contact privacy logic
    const showContact = event.isContactVisible || !isGuest;
    const contactDisplay = showContact ? (event.contactPhone || 'No contact number') : 'Visible to verified members';

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Cover Image */}
            <View style={styles.imageContainer}>
                {event.coverImageUrl ? (
                    <Image source={{ uri: event.coverImageUrl }} style={styles.coverImage} />
                ) : (
                    <View style={[styles.imagePlaceholder, { backgroundColor: isDark ? '#333' : '#ffe0b2' }]}>
                        <MaterialCommunityIcons name="image-outline" size={60} color={theme.primary} />
                    </View>
                )}
                {/* Float Category */}
                <View style={[styles.floatCategory, { backgroundColor: theme.primary }]}>
                    <Text style={styles.floatCategoryText}>{event.category}</Text>
                </View>
            </View>

            {/* Event Header Info */}
            <View style={[styles.detailsSection, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.titleRow}>
                    <Text style={[styles.title, { color: theme.textPrimary }]}>{event.title}</Text>
                    <TouchableOpacity onPress={handleShare}>
                        <MaterialCommunityIcons name="share-variant" size={24} color={theme.primary} style={{ padding: 5 }} />
                    </TouchableOpacity>
                </View>
                
                <Text style={[styles.orgName, { color: theme.textSecondary }]}>
                    👤 {t('event.organizer')}: {event.createdByName}
                </Text>

                <View style={styles.divider} />

                {/* Timing */}
                <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="clock-outline" size={22} color={theme.primary} />
                    <View style={styles.infoTextContainer}>
                        <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{t('event.time')}</Text>
                        <Text style={[styles.infoValue, { color: theme.textPrimary }]}>
                            {event.eventDate ? event.eventDate.toDate().toLocaleDateString() : ''} | {event.startTime} - {event.endTime}
                        </Text>
                    </View>
                </View>

                {/* Address & Maps */}
                <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="map-marker-outline" size={22} color={theme.primary} />
                    <View style={styles.infoTextContainer}>
                        <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{t('event.location')}</Text>
                        <Text style={[styles.infoValue, { color: theme.textPrimary }]}>
                            {event.address}, {event.city}
                        </Text>
                        <TouchableOpacity style={styles.mapLink} onPress={handleOpenMap}>
                            <Text style={[styles.mapLinkText, { color: theme.primary }]}>🗺️ Open Google Maps</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Contact */}
                <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="phone-outline" size={22} color={theme.primary} />
                    <View style={styles.infoTextContainer}>
                        <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{t('event.contactNumber')}</Text>
                        <Text style={[styles.infoValue, { color: theme.textPrimary }]}>
                            {event.contactPersonName} - {contactDisplay}
                        </Text>
                    </View>
                </View>

                <View style={styles.divider} />

                {/* Description */}
                <Text style={[styles.infoLabel, { color: theme.textSecondary, marginBottom: 5 }]}>{t('event.description')}</Text>
                <Text style={[styles.descText, { color: theme.textPrimary }]}>{event.description}</Text>
            </View>

            {/* Reminders Option */}
            <TouchableOpacity
                style={[styles.reminderBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                onPress={handleAddToReminders}
            >
                <MaterialCommunityIcons name="bell-plus-outline" size={20} color={theme.primary} />
                <Text style={[styles.reminderBtnText, { color: theme.textPrimary }]}>{t('event.addToCalendar')}</Text>
            </TouchableOpacity>

            {/* RSVPs Area */}
            <View style={[styles.rsvpCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.rsvpTitle, { color: theme.textPrimary }]}>
                    📊 {t('event.rsvpHeading')}
                </Text>
                
                <Text style={[styles.rsvpCountText, { color: theme.textSecondary }]}>
                    ✅ {t('event.rsvpCount', { count: countGoing })} | ⭐ {countInterested} interested
                </Text>

                <View style={styles.rsvpButtonContainer}>
                    <TouchableOpacity
                        style={[
                            styles.rsvpBtn,
                            { borderColor: theme.border },
                            userRsvpStatus === 'going' && { backgroundColor: theme.primary }
                        ]}
                        onPress={() => handleRSVP('going')}
                    >
                        <Text style={[styles.rsvpBtnText, { color: userRsvpStatus === 'going' ? '#fff' : theme.textPrimary }]}>
                            Going
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.rsvpBtn,
                            { borderColor: theme.border },
                            userRsvpStatus === 'interested' && { backgroundColor: theme.primary }
                        ]}
                        onPress={() => handleRSVP('interested')}
                    >
                        <Text style={[styles.rsvpBtnText, { color: userRsvpStatus === 'interested' ? '#fff' : theme.textPrimary }]}>
                            Interested
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.rsvpBtn,
                            { borderColor: theme.border },
                            userRsvpStatus === 'cannot_attend' && { backgroundColor: theme.error }
                        ]}
                        onPress={() => handleRSVP('cannot_attend')}
                    >
                        <Text style={[styles.rsvpBtnText, { color: userRsvpStatus === 'cannot_attend' ? '#fff' : theme.textPrimary }]}>
                            No
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Moderation Status (Only shown to creator) */}
            {event.createdByUserId === currentUserId && (
                <View style={[styles.moderationCard, { backgroundColor: event.status === 'approved' ? '#e8f5e9' : '#fff3e0' }]}>
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: event.status === 'approved' ? '#2e7d32' : '#e65100' }}>
                        {t('event.moderationStatus', { status: event.status.toUpperCase() })}
                    </Text>
                    {event.status === 'pending' && (
                        <Text style={{ fontSize: 11, color: '#666', marginTop: 4 }}>
                            {t('event.submittedModeration')}
                        </Text>
                    )}
                </View>
            )}

            {/* Report */}
            <TouchableOpacity style={styles.reportBtn} onPress={handleReport}>
                <Text style={styles.reportBtnText}>⚠️ {t('event.reportEvent')}</Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    imageContainer: { height: 200, width: '100%', position: 'relative' },
    coverImage: { height: '100%', width: '100%', resizeMode: 'cover' },
    imagePlaceholder: { height: '100%', width: '100%', justifyContent: 'center', alignItems: 'center' },
    floatCategory: { position: 'absolute', bottom: 12, left: 12, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12 },
    floatCategoryText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
    detailsSection: { margin: 16, padding: 16, borderRadius: 12, borderWidth: 1 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 20, fontWeight: 'bold', flex: 1, marginRight: 10 },
    orgName: { fontSize: 13, marginTop: 5 },
    divider: { height: 1, backgroundColor: '#eee', marginVertical: 12 },
    infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
    infoTextContainer: { marginLeft: 12, flex: 1 },
    infoLabel: { fontSize: 11 },
    infoValue: { fontSize: 14, fontWeight: '600', marginTop: 2 },
    mapLink: { marginTop: 4 },
    mapLinkText: { fontSize: 13, fontWeight: 'bold' },
    descText: { fontSize: 14, lineHeight: 20 },
    reminderBtn: {
        marginHorizontal: 16, padding: 12, borderRadius: 8, borderWidth: 1,
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 16
    },
    reminderBtnText: { fontSize: 14, fontWeight: 'bold', marginLeft: 8 },
    rsvpCard: { marginHorizontal: 16, padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
    rsvpTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 5 },
    rsvpCountText: { fontSize: 13, marginBottom: 12 },
    rsvpButtonContainer: { flexDirection: 'row', justifyContent: 'space-between' },
    rsvpBtn: { width: '31%', height: 44, borderRadius: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
    rsvpBtnText: { fontSize: 13, fontWeight: 'bold' },
    moderationCard: { marginHorizontal: 16, padding: 12, borderRadius: 8, marginBottom: 16 },
    reportBtn: { paddingVertical: 15, alignItems: 'center' },
    reportBtnText: { color: '#d32f2f', fontSize: 13, fontWeight: '600' }
});
