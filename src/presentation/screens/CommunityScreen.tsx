import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl, ScrollView, Image
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../core/theme/ThemeProvider';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import {
    getApprovedAnnouncements,
    getApprovedUpcomingEvents,
    CommunityAnnouncement
} from '../../data/firebase/firestoreService';
import { CommunityEvent } from '../../domain/models/Event';

export const CommunityScreen = () => {
    const { t } = useTranslation();
    const { theme, isDark } = useTheme();
    const navigation = useNavigation<NavigationProp<any>>();

    const isGuest = useSelector((state: RootState) => state.app.isGuest);
    const currentUserId = useSelector((state: RootState) => state.app.isGuest ? null : 'logged_in_uid'); // mock or auth id

    const [announcements, setAnnouncements] = useState<CommunityAnnouncement[]>([]);
    const [events, setEvents] = useState<CommunityEvent[]>([]);
    
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Filter tab toggle: 'announcements' | 'events'
    const [activeTab, setActiveTab] = useState<'announcements' | 'events'>('announcements');

    const fetchAllData = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);

        try {
            const [annList, evtList] = await Promise.all([
                getApprovedAnnouncements(),
                getApprovedUpcomingEvents()
            ]);
            setAnnouncements(annList);
            setEvents(evtList);
        } catch (e) {
            console.warn('[Community] Fetch error:', e);
        } finally {
            setLoading(false);
            if (isRefresh) setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            fetchAllData();
        }, [fetchAllData])
    );

    const onRefresh = useCallback(() => {
        fetchAllData(true);
    }, [fetchAllData]);

    const handleAddEventPress = () => {
        if (isGuest) {
            alert(t('profile.guestMessage'));
            return;
        }
        navigation.navigate('AddEvent');
    };

    const renderAnnouncementItem = ({ item }: { item: CommunityAnnouncement }) => {
        // Find matching icon for category
        let categoryIcon: any = 'information-outline';
        if (item.category === 'Religious') categoryIcon = 'brightness-5';
        else if (item.category === 'Education') categoryIcon = 'school-outline';
        else if (item.category === 'Emergency') categoryIcon = 'alert-decagram-outline';
        else if (item.category === 'Meeting') categoryIcon = 'account-group-outline';
        else if (item.category === 'Achievement') categoryIcon = 'trophy-outline';

        return (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.announcementHeader}>
                    <View style={styles.categoryRow}>
                        <MaterialCommunityIcons name={categoryIcon} size={18} color={theme.primary} />
                        <Text style={[styles.categoryText, { color: theme.primary }]}>{item.category}</Text>
                    </View>
                    {item.isPinned && (
                        <View style={styles.pinTag}>
                            <MaterialCommunityIcons name="pin" size={14} color="#d32f2f" />
                            <Text style={styles.pinTagText}>Pinned</Text>
                        </View>
                    )}
                </View>
                <Text style={[styles.announcementTitle, { color: theme.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.announcementDesc, { color: theme.textSecondary }]}>{item.description}</Text>
                <Text style={styles.timeTag}>
                    📅 {new Date(item.publishedAt.seconds * 1000).toLocaleDateString()}
                </Text>
            </View>
        );
    };

    const renderEventItem = ({ item }: { item: CommunityEvent }) => (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
        >
            <View style={styles.eventRow}>
                {item.coverImageUrl ? (
                    <Image source={{ uri: item.coverImageUrl }} style={styles.eventThumb} />
                ) : (
                    <View style={[styles.eventThumbPlaceholder, { backgroundColor: isDark ? '#333' : '#ffe0b2' }]}>
                        <MaterialCommunityIcons name="calendar" size={24} color={theme.primary} />
                    </View>
                )}
                <View style={styles.eventInfo}>
                    <Text style={[styles.eventTitle, { color: theme.textPrimary }]} numberOfLines={1}>{item.title}</Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
                        📅 {item.eventDate ? item.eventDate.toDate().toLocaleDateString() : ''} | ⏰ {item.startTime}
                    </Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
                        📍 {item.address}, {item.city}
                    </Text>
                    <Text style={{ color: theme.primary, fontSize: 11, fontWeight: 'bold', marginTop: 4 }}>
                        {t('home.viewEvent')} →
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    if (loading && !refreshing) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Top Toggle Switch */}
            <View style={[styles.toggleBar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
                <TouchableOpacity
                    style={[styles.toggleBtn, activeTab === 'announcements' && { borderBottomColor: theme.primary, borderBottomWidth: 3 }]}
                    onPress={() => setActiveTab('announcements')}
                >
                    <Text style={[styles.toggleText, { color: activeTab === 'announcements' ? theme.primary : theme.textSecondary }]}>
                        📢 {t('community.announcements')}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.toggleBtn, activeTab === 'events' && { borderBottomColor: theme.primary, borderBottomWidth: 3 }]}
                    onPress={() => setActiveTab('events')}
                >
                    <Text style={[styles.toggleText, { color: activeTab === 'events' ? theme.primary : theme.textSecondary }]}>
                        📅 {t('community.upcomingEvents')}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* List View */}
            {activeTab === 'announcements' ? (
                <FlatList
                    data={announcements}
                    keyExtractor={(item) => item.id || ''}
                    renderItem={renderAnnouncementItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <MaterialCommunityIcons name="bullhorn-outline" size={50} color={theme.textSecondary} />
                            <Text style={{ color: theme.textSecondary, marginTop: 10 }}>{t('community.noBirthdays')}</Text>
                        </View>
                    }
                />
            ) : (
                <View style={{ flex: 1 }}>
                    {/* Add Event Button for verified members */}
                    <TouchableOpacity
                        style={[styles.floatingAddBtn, { backgroundColor: theme.primary }]}
                        onPress={handleAddEventPress}
                    >
                        <MaterialCommunityIcons name="plus" size={24} color="#fff" />
                        <Text style={styles.floatingAddBtnText}>{t('community.addEvent')}</Text>
                    </TouchableOpacity>

                    <FlatList
                        data={events}
                        keyExtractor={(item) => item.id}
                        renderItem={renderEventItem}
                        contentContainerStyle={[styles.listContent, { paddingBottom: 80 }]}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
                        }
                        ListEmptyComponent={
                            <View style={styles.empty}>
                                <MaterialCommunityIcons name="calendar-blank-outline" size={50} color={theme.textSecondary} />
                                <Text style={{ color: theme.textSecondary, marginTop: 10 }}>{t('community.noEvents')}</Text>
                            </View>
                        }
                    />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    toggleBar: { flexDirection: 'row', height: 50, borderBottomWidth: 1 },
    toggleBtn: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    toggleText: { fontSize: 14, fontWeight: 'bold' },
    listContent: { padding: 16 },
    card: {
        padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04, shadowRadius: 3, elevation: 1
    },
    announcementHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    categoryRow: { flexDirection: 'row', alignItems: 'center' },
    categoryText: { fontSize: 12, fontWeight: 'bold', marginLeft: 4 },
    pinTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffebee', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    pinTagText: { color: '#d32f2f', fontSize: 9, fontWeight: 'bold', marginLeft: 2 },
    announcementTitle: { fontSize: 15, fontWeight: 'bold', marginTop: 8 },
    announcementDesc: { fontSize: 13, marginTop: 4, lineHeight: 18 },
    timeTag: { fontSize: 10, color: '#aaa', marginTop: 8, textAlign: 'right' },
    eventRow: { flexDirection: 'row', alignItems: 'center' },
    eventThumb: { width: 60, height: 60, borderRadius: 8, resizeMode: 'cover' },
    eventThumbPlaceholder: { width: 60, height: 60, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    eventInfo: { flex: 1, marginLeft: 12 },
    eventTitle: { fontSize: 15, fontWeight: 'bold' },
    empty: { alignItems: 'center', marginTop: 50 },
    floatingAddBtn: {
        position: 'absolute', bottom: 16, right: 16, zIndex: 10,
        flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
        paddingHorizontal: 20, borderRadius: 30, elevation: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2, shadowRadius: 5
    },
    floatingAddBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold', marginLeft: 6 }
});
