import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    FlatList, ActivityIndicator, Image, ScrollView
} from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store';
import { searchDirectoryProfiles, MemberProfile } from '../../data/firebase/firestoreService';
import { clearGuestMode } from '../store/slices/appSlice';

export const DirectoryScreen = () => {
    const navigation = useNavigation<NavigationProp<any>>();
    const dispatch = useDispatch();
    const { theme, isDark } = useTheme();
    const { t } = useTranslation();

    const isGuest = useSelector((state: RootState) => state.app.isGuest);

    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [members, setMembers] = useState<MemberProfile[]>([]);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [selectedCity, setSelectedCity] = useState<string | null>(null);
    const [selectedProfession, setSelectedProfession] = useState<string | null>(null);
    const [bloodDonorOnly, setBloodDonorOnly] = useState(false);

    // Filter selectors options
    const cities = ['Mumbai', 'Pune', 'Nashik', 'Kolhapur'];
    const professions = ['Software Engineer', 'Doctor (Pediatrician)', 'Traditional Temple Priest', 'Civil Contractor', 'Teacher'];

    useEffect(() => {
        if (!isGuest) {
            fetchDirectory();
        }
    }, [isGuest, selectedCity, selectedProfession, bloodDonorOnly]);

    const fetchDirectory = async () => {
        setLoading(true);
        setError(null);
        try {
            const results = await searchDirectoryProfiles({
                queryText: searchText,
                city: selectedCity || undefined,
                profession: selectedProfession || undefined,
                isBloodDonorOnly: bloodDonorOnly
            });
            setMembers(results);
        } catch (e: any) {
            console.error('[Directory] Fetch error details:', e);
            setError('Failed to load member directory. Please check your connection or rules.');
        } finally {
            setLoading(false);
        }
    };

    const handleSearchSubmit = () => {
        fetchDirectory();
    };

    const handleClearFilters = () => {
        setSelectedCity(null);
        setSelectedProfession(null);
        setBloodDonorOnly(false);
        setSearchText('');
    };

    const handleLoginRedirect = () => {
        dispatch(clearGuestMode());
    };

    // If GUEST: Render warning block instead of search list
    if (isGuest) {
        return (
            <View style={[styles.guestContainer, { backgroundColor: theme.background }]}>
                <View style={[styles.guestCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <MaterialCommunityIcons name="lock-outline" size={60} color={theme.primary} style={{ marginBottom: 15 }} />
                    <Text style={[styles.guestTitle, { color: theme.textPrimary }]}>
                        Access Restricted
                    </Text>
                    <Text style={[styles.guestMessage, { color: theme.textSecondary }]}>
                        The member directory is only accessible to authenticated members of the Gurav Samaj community.
                    </Text>
                    
                    <TouchableOpacity
                        style={[styles.guestButton, { backgroundColor: theme.primary }]}
                        onPress={handleLoginRedirect}
                    >
                        <Text style={styles.guestButtonText}>
                            Log In / लॉग इन करा
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    const renderMemberCard = ({ item }: { item: MemberProfile }) => (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => navigation.navigate('MemberDetail', { memberId: item.uid })}
        >
            <View style={styles.cardHeader}>
                {item.profileImageUrl ? (
                    <Image source={{ uri: item.profileImageUrl }} style={styles.avatarImage} />
                ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? '#333' : '#ffe0b2' }]}>
                        <MaterialCommunityIcons name="account-outline" size={28} color={theme.primary} />
                    </View>
                )}
                <View style={styles.cardInfo}>
                    <View style={styles.nameRow}>
                        <Text style={[styles.memberName, { color: theme.textPrimary }]}>{item.fullName}</Text>
                        {item.isVerifiedMember && (
                            <MaterialCommunityIcons name="decagram" size={16} color="#00e676" style={{ marginLeft: 5 }} />
                        )}
                    </View>
                    <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 2 }}>
                        🏢 {item.profession || 'Member'} | 📍 {item.city || 'City'}
                    </Text>
                    {item.isBloodDonor && item.bloodGroup && (
                        <View style={[styles.bloodBadge, { backgroundColor: '#ffebee' }]}>
                            <Text style={{ color: '#d32f2f', fontSize: 10, fontWeight: 'bold' }}>
                                🩸 {item.bloodGroup} Donor
                            </Text>
                        </View>
                    )}
                </View>
                <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Search Bar */}
            <View style={styles.searchRow}>
                <TextInput
                    style={[styles.searchInput, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surface }]}
                    placeholder={t('directory.searchPlaceholder')}
                    placeholderTextColor={theme.textSecondary}
                    value={searchText}
                    onChangeText={setSearchText}
                    onSubmitEditing={handleSearchSubmit}
                />
                <TouchableOpacity
                    style={[styles.searchBtn, { backgroundColor: theme.primary }]}
                    onPress={handleSearchSubmit}
                >
                    <MaterialCommunityIcons name="magnify" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* Quick Filters Options */}
            <View style={styles.filterScrollView}>
                <ScrollView horizontal={true} showsHorizontalScrollIndicator={false}>
                    {/* Clear Filters */}
                    <TouchableOpacity
                        style={[styles.filterChip, { borderColor: theme.border }]}
                        onPress={handleClearFilters}
                    >
                        <Text style={{ color: theme.textSecondary, fontSize: 12 }}>✕ Clear</Text>
                    </TouchableOpacity>

                    {/* Blood Donor Option */}
                    <TouchableOpacity
                        style={[
                            styles.filterChip,
                            { borderColor: theme.border },
                            bloodDonorOnly && { backgroundColor: '#ffebee', borderColor: '#d32f2f' }
                        ]}
                        onPress={() => setBloodDonorOnly(!bloodDonorOnly)}
                    >
                        <Text style={{ color: bloodDonorOnly ? '#d32f2f' : theme.textPrimary, fontSize: 12, fontWeight: bloodDonorOnly ? 'bold' : 'normal' }}>
                            🩸 {t('directory.filterBloodDonor')}
                        </Text>
                    </TouchableOpacity>

                    {/* City selections */}
                    {cities.map((city) => (
                        <TouchableOpacity
                            key={city}
                            style={[
                                styles.filterChip,
                                { borderColor: theme.border },
                                selectedCity === city && { backgroundColor: theme.primary, borderColor: theme.primary }
                            ]}
                            onPress={() => setSelectedCity(selectedCity === city ? null : city)}
                        >
                            <Text style={{ color: selectedCity === city ? '#fff' : theme.textPrimary, fontSize: 12 }}>
                                📍 {city}
                            </Text>
                        </TouchableOpacity>
                    ))}

                    {/* Profession selections */}
                    {professions.map((prof) => (
                        <TouchableOpacity
                            key={prof}
                            style={[
                                styles.filterChip,
                                { borderColor: theme.border },
                                selectedProfession === prof && { backgroundColor: theme.primary, borderColor: theme.primary }
                            ]}
                            onPress={() => setSelectedProfession(selectedProfession === prof ? null : prof)}
                        >
                            <Text style={{ color: selectedProfession === prof ? '#fff' : theme.textPrimary, fontSize: 12 }}>
                                {prof}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Member List */}
            {error ? (
                <View style={styles.centered}>
                    <Text style={{ color: '#d32f2f', marginBottom: 15, paddingHorizontal: 20, textAlign: 'center' }}>{error}</Text>
                    <TouchableOpacity
                        style={[styles.retryButton, { backgroundColor: theme.primary }]}
                        onPress={fetchDirectory}
                    >
                        <Text style={styles.retryButtonText}>Retry / पुन्हा प्रयत्न करा</Text>
                    </TouchableOpacity>
                </View>
            ) : loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={theme.primary} />
                </View>
            ) : (
                <FlatList
                    data={members}
                    keyExtractor={(item) => item.uid}
                    renderItem={renderMemberCard}
                    refreshing={loading}
                    onRefresh={fetchDirectory}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons name="account-search-outline" size={50} color={theme.textSecondary} />
                            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                                {t('directory.emptyDirectory')}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    guestContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    guestCard: {
        width: '100%', padding: 25, borderRadius: 16, borderWidth: 1,
        alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 8, elevation: 3
    },
    guestTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
    guestMessage: { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
    guestButton: { width: '100%', height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    guestButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    searchRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 16, marginBottom: 10 },
    searchInput: { flex: 1, height: 50, borderRadius: 8, borderWidth: 1, paddingHorizontal: 15, fontSize: 15 },
    searchBtn: { width: 50, height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
    filterScrollView: { height: 45, marginBottom: 15, paddingLeft: 16 },
    filterChip: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        borderWidth: 1, marginRight: 8, height: 35,
        justifyContent: 'center', alignItems: 'center', flexDirection: 'row'
    },
    card: {
        padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03, shadowRadius: 2, elevation: 1
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center' },
    avatarPlaceholder: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    avatarImage: { width: 44, height: 44, borderRadius: 22 },
    cardInfo: { flex: 1, marginLeft: 12 },
    nameRow: { flexDirection: 'row', alignItems: 'center' },
    memberName: { fontSize: 15, fontWeight: 'bold' },
    bloodBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', marginTop: 5 },
    emptyContainer: { alignItems: 'center', marginTop: 40 },
    emptyText: { fontSize: 14, marginTop: 10, textAlign: 'center' },
    retryButton: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
    retryButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 }
});
