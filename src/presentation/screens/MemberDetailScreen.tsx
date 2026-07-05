import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Linking, Alert
} from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import {
    getMemberProfile,
    createContactRequest,
    getContactRequestsForUser,
    MemberProfile,
    ContactRequest
} from '../../data/firebase/firestoreService';
import { getCurrentUser } from '../../data/firebase/authService';

type ParamList = {
    MemberDetail: {
        memberId: string;
    };
};

export const MemberDetailScreen = () => {
    const route = useRoute<RouteProp<ParamList, 'MemberDetail'>>();
    const navigation = useNavigation();
    const { theme, isDark } = useTheme();
    const { t } = useTranslation();
    const { memberId } = route.params;

    const isGuest = useSelector((state: RootState) => state.app.isGuest);
    const currentUserName = useSelector((state: RootState) => state.app.userName) || 'Samaj Member';

    const currentUser = getCurrentUser();
    const currentUserId = currentUser ? currentUser.uid : 'guest';

    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<MemberProfile | null>(null);
    const [error, setError] = useState<string | null>(null);
    
    // Contact Request states
    const [isRequestSent, setIsRequestSent] = useState(false);
    const [requestStatus, setRequestStatus] = useState<string | null>(null);

    const fetchMemberProfile = async () => {
        setLoading(true);
        setError(null);
        try {
            const p = await getMemberProfile(memberId);
            if (!p) {
                setError('Member profile not found.');
                setLoading(false);
                return;
            }
            setProfile(p);

            // Fetch and match contact request status
            if (currentUser && !isGuest) {
                const requests = await getContactRequestsForUser(currentUserId);
                const match = requests.sent.find(r => r.receiverId === memberId);
                if (match) {
                    setIsRequestSent(true);
                    setRequestStatus(match.status);
                }
            }
        } catch (e: any) {
            console.error('[MemberDetail] Fetch error:', e);
            setError('Failed to fetch member details.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMemberProfile();
    }, [memberId, currentUserId]);

    const handleCall = () => {
        if (!profile) return;
        const number = profile.phoneNumber || '';
        if (!number) return;
        Linking.openURL(`tel:${number}`).catch(() => {
            Alert.alert('Error', 'Could not initiate phone call.');
        });
    };

    const handleWhatsApp = () => {
        if (!profile) return;
        const number = profile.phoneNumber || '';
        if (!number) return;
        
        const cleanNum = number.replace(/[^0-9]/g, '');
        const formattedNum = cleanNum.startsWith('91') && cleanNum.length > 10 ? cleanNum : `91${cleanNum}`;
        const url = `whatsapp://send?phone=${formattedNum}`;

        Linking.openURL(url).catch(() => {
            const webUrl = `https://wa.me/${formattedNum}`;
            Linking.openURL(webUrl).catch(() => {
                Alert.alert('Error', 'Could not open WhatsApp.');
            });
        });
    };

    const handleRequestContact = async () => {
        if (isGuest || !currentUser) {
            Alert.alert('Restricted', 'Please log in to send contact requests.');
            return;
        }

        try {
            await createContactRequest(currentUserId, currentUserName, memberId, profile?.fullName || 'Member');
            setIsRequestSent(true);
            setRequestStatus('pending');
            Alert.alert('Request Sent', 'A contact request has been sent to this member.');
        } catch (e: any) {
            console.error('[MemberDetail] Request contact error:', e);
            Alert.alert('Request Failed', e?.message || 'Could not send contact request.');
        }
    };

    if (loading) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    if (error || !profile) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <Text style={{ color: '#d32f2f', marginBottom: 15 }}>{error || 'An error occurred.'}</Text>
                <TouchableOpacity
                    style={[styles.retryButton, { backgroundColor: theme.primary }]}
                    onPress={fetchMemberProfile}
                >
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>Retry / पुन्हा प्रयत्न करा</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Access control: details are shown if caller owns the profile, is admin, or details are explicitly visible
    const isOwner = currentUserId === memberId;
    const isContactApproved = requestStatus === 'approved';
    const showPhone = profile.showPhoneNumber || isContactApproved || isOwner;
    const showWhatsApp = profile.showWhatsApp || isContactApproved || isOwner;

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Profile Header */}
            <View style={[styles.profileHeaderCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={[styles.avatarContainer, { backgroundColor: isDark ? '#333' : '#ffe0b2' }]}>
                    {profile.profileImageUrl ? (
                        <Image source={{ uri: profile.profileImageUrl }} style={styles.avatarImage} />
                    ) : (
                        <MaterialCommunityIcons name="account" size={60} color={theme.primary} />
                    )}
                </View>
                <View style={styles.nameRow}>
                    <Text style={[styles.name, { color: theme.textPrimary }]}>{profile.fullName}</Text>
                    {profile.isVerifiedMember && (
                        <MaterialCommunityIcons name="decagram" size={20} color="#00e676" style={{ marginLeft: 5 }} />
                    )}
                </View>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                    🏢 {profile.profession || 'Member'} | 📍 {profile.city || 'City'}
                </Text>
            </View>

            {/* General Info Card */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.sectionHeading, { color: theme.primary }]}>{t('directory.about')}</Text>
                <Text style={[styles.bodyText, { color: theme.textPrimary }]}>
                    {profile.about || 'No details provided.'}
                </Text>
                
                {profile.serviceCategories && profile.serviceCategories.length > 0 && (
                    <View style={{ marginTop: 12 }}>
                        <Text style={[styles.sectionHeading, { color: theme.primary }]}>{t('directory.services')}</Text>
                        <View style={styles.servicesGrid}>
                            {profile.serviceCategories.map((item) => (
                                <View key={item} style={[styles.serviceChip, { backgroundColor: isDark ? '#2e2e2e' : '#fff3e0' }]}>
                                    <Text style={{ color: theme.primary, fontSize: 12, fontWeight: 'bold' }}>{item}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {profile.isBloodDonor && profile.bloodGroup && (
                    <View style={styles.bloodDonorContainer}>
                        <MaterialCommunityIcons name="water" size={24} color="#d32f2f" />
                        <Text style={{ color: '#d32f2f', fontWeight: 'bold', fontSize: 14, marginLeft: 5 }}>
                            {t('directory.bloodDonorStatus')}: {profile.bloodGroup}
                        </Text>
                    </View>
                )}
            </View>

            {/* Contact Actions Area */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.sectionHeading, { color: theme.primary, marginBottom: 12 }]}>
                    📞 Contact Information
                </Text>

                {/* Show details directly if settings allow or request approved */}
                {(showPhone || showWhatsApp) ? (
                    <View style={styles.contactDetailsRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Phone Number</Text>
                            <Text style={{ color: theme.textPrimary, fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>
                                {profile.phoneNumber || 'Hidden'}
                            </Text>
                        </View>
                        <View style={styles.actionButtonsRow}>
                            {showPhone && profile.phoneNumber && (
                                <TouchableOpacity 
                                    style={[styles.contactCircleBtn, { backgroundColor: '#e8f5e9' }]}
                                    onPress={handleCall}
                                >
                                    <MaterialCommunityIcons name="phone" size={24} color="#2e7d32" />
                                </TouchableOpacity>
                            )}

                            {showWhatsApp && profile.phoneNumber && (
                                <TouchableOpacity 
                                    style={[styles.contactCircleBtn, { backgroundColor: '#e8f5e9', marginLeft: 10 }]}
                                    onPress={handleWhatsApp}
                                >
                                    <MaterialCommunityIcons name="whatsapp" size={24} color="#2e7d32" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                ) : (
                    // Hidden: Render Request Box
                    <View style={styles.contactHiddenBox}>
                        <MaterialCommunityIcons name="eye-off-outline" size={28} color={theme.textSecondary} />
                        <Text style={[styles.contactHiddenText, { color: theme.textSecondary }]}>
                            {t('directory.phoneHidden')}
                        </Text>

                        {isRequestSent ? (
                            <View style={[styles.requestSentTag, { backgroundColor: isDark ? '#333' : '#f5f5f5' }]}>
                                <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: 'bold' }}>
                                    ✓ Contact Requested ({requestStatus?.toUpperCase()})
                                </Text>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={[styles.requestBtn, { backgroundColor: theme.primary }]}
                                  onPress={handleRequestContact}
                            >
                                <Text style={styles.requestBtnText}>
                                    {t('directory.requestContact')}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    profileHeaderCard: {
        padding: 20, borderRadius: 12, borderWidth: 1, alignItems: 'center', marginBottom: 15,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
    },
    avatarContainer: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    avatarImage: { width: 100, height: 100, borderRadius: 50 },
    nameRow: { flexDirection: 'row', alignItems: 'center' },
    name: { fontSize: 20, fontWeight: 'bold' },
    subtitle: { fontSize: 13, marginTop: 4 },
    card: {
        padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 15,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 4, elevation: 1
    },
    sectionHeading: { fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
    bodyText: { fontSize: 14, lineHeight: 22 },
    servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
    serviceChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, marginRight: 8, marginBottom: 8 },
    bloodDonorContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
    contactDetailsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    actionButtonsRow: { flexDirection: 'row' },
    contactCircleBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    contactHiddenBox: { alignItems: 'center', paddingVertical: 10 },
    contactHiddenText: { fontSize: 13, marginVertical: 10, textAlignment: 'center' },
    requestBtn: { paddingVertical: 12, paddingHorizontal: 25, borderRadius: 20 },
    requestBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
    requestSentTag: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, borderWidth: 1, borderColor: '#ccc', marginTop: 5 },
    retryButton: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 }
});
