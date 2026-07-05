import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRoute, RouteProp, useNavigation, NavigationProp } from '@react-navigation/native';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';
import { getApprovedUpcomingEvents } from '../../data/firebase/firestoreService';
import { CommunityEvent } from '../../domain/models/Event';

type ParamList = {
    FestivalDetail: {
        festivalName: string;
        dateStr: string;
    };
};

export const FestivalDetailScreen = () => {
    const route = useRoute<RouteProp<ParamList, 'FestivalDetail'>>();
    const navigation = useNavigation<NavigationProp<any>>();
    const { theme } = useTheme();
    const { t, i18n } = useTranslation();
    const { festivalName, dateStr } = route.params;

    const [loading, setLoading] = useState(true);
    const [linkedEvent, setLinkedEvent] = useState<CommunityEvent | null>(null);

    useEffect(() => {
        const fetchLinkedEvents = async () => {
            try {
                const events = await getApprovedUpcomingEvents();
                // Find event on the same day OR matching festival name
                const matched = events.find(
                    e => {
                        if (!e.eventDate) return false;
                        const evIsoDate = e.eventDate.toDate().toISOString().split('T')[0];
                        return evIsoDate === dateStr || e.title.toLowerCase().includes(festivalName.toLowerCase());
                    }
                );
                if (matched) setLinkedEvent(matched);
            } catch (e) {
                console.warn('[FestivalDetail] Error finding events:', e);
            } finally {
                setLoading(false);
            }
        };
        fetchLinkedEvents();
    }, [festivalName, dateStr]);

    // Custom description lookup depending on the festival name
    const getFestivalImportance = (): string => {
        const lowerName = festivalName.toLowerCase();
        if (lowerName.includes('shiv') || lowerName.includes('shravan')) {
            return i18n.language === 'mr'
                ? 'महाशिवरात्री हा हिंदू धर्मातील प्रमुख सण असून यादिवशी भगवान शिवाची विशेष पूजा-अर्चना आणि उपवास केला जातो.'
                : 'Mahashivratri is a major Hindu festival dedicated to Lord Shiva, marked by night-long prayers, fasting, and special abhishekams.';
        }
        if (lowerName.includes('ganesh') || lowerName.includes('chaturthi')) {
            return i18n.language === 'mr'
                ? 'गणेश चतुर्थी हा श्री गणेशाचा जन्मोत्सव म्हणून साजरा केला जातो. हा बुद्धी आणि अडथळे दूर करणाऱ्या देवतेचा मोठा उत्सव आहे.'
                : 'Ganesh Chaturthi celebrates the birth of Lord Ganesha, the lord of wisdom and remover of obstacles.';
        }
        if (lowerName.includes('diwali') || lowerName.includes('deepavali') || lowerName.includes('luxmi')) {
            return i18n.language === 'mr'
                ? 'दिवाळी म्हणजे अंधारावर प्रकाशाच्या, वाईटावर चांगल्याच्या विजयाचे प्रतीक असलेला दिव्यांचा सण.'
                : 'Diwali is the festival of lights symbolizing the victory of light over darkness and good over evil.';
        }
        if (lowerName.includes('republic') || lowerName.includes('independent')) {
            return i18n.language === 'mr'
                ? 'हा भारताचा राष्ट्रीय सण असून लोकशाही प्रजासत्ताक मूल्यांची आठवण करून देतो.'
                : 'This is a national festival of India commemorating patriotic and democratic values.';
        }
        
        return i18n.language === 'mr'
            ? 'हा दिवस सांस्कृतिक आणि धार्मिक महत्त्वाचा असून विविध शुभ विधींनी संपन्न केला जातो.'
            : 'This day holds cultural and spiritual significance and is observed with traditional rituals and prayers.';
    };

    if (loading) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Festival Card */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.title, { color: theme.primary }]}>🌟 {festivalName}</Text>
                <Text style={[styles.dateText, { color: theme.textSecondary }]}>
                    📅 {new Date(dateStr).toLocaleDateString(i18n.language === 'mr' ? 'mr-IN' : 'en-IN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </Text>

                <View style={styles.divider} />

                <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
                    {i18n.language === 'mr' ? 'महत्व आणि इतिहास' : 'Significance & Background'}
                </Text>
                <Text style={[styles.bodyText, { color: theme.textSecondary }]}>
                    {getFestivalImportance()}
                </Text>

                <View style={styles.divider} />

                <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
                    {i18n.language === 'mr' ? 'पूजा आणि विधी वेळा' : 'Timing & Puja Muhurat'}
                </Text>
                <Text style={[styles.bodyText, { color: theme.textSecondary }]}>
                    {i18n.language === 'mr'
                        ? '• सूर्योदय दर्शन आणि पवित्र स्नान: पहाटे ५:४५ ते ६:३०\n• विशेष नैवेद्य आणि देवपूजा मुहूर्त: सकाळी ९:३० ते दुपारी १२:१५\n• सायंकाळची महाआरती: संध्याकाळी ६:४५ वाजता'
                        : '• Sunrise Darshan & Snanam: 05:45 AM - 06:30 AM\n• Auspicious Puja Muhurat: 09:30 AM - 12:15 PM\n• Evening Maha Aarti & Prayers: 06:45 PM'}
                </Text>
            </View>

            {/* Linked Community Event */}
            {linkedEvent ? (
                <View style={[styles.card, { backgroundColor: '#e3f2fd', borderColor: '#90caf9' }]}>
                    <Text style={[styles.sectionHeading, { color: '#0d47a1', marginBottom: 5 }]}>
                        🤝 {i18n.language === 'mr' ? 'संबंधित समाज कार्यक्रम' : 'Linked Community Event'}
                    </Text>
                    <Text style={{ fontSize: 13, color: '#1565c0', fontWeight: 'bold' }}>{linkedEvent.title}</Text>
                    <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 4 }}>
                        📍 {linkedEvent.address}, {linkedEvent.city}
                    </Text>
                    
                    <TouchableOpacity
                        style={[styles.eventLinkBtn, { backgroundColor: theme.primary }]}
                        onPress={() => navigation.navigate('EventDetail', { eventId: linkedEvent.id })}
                    >
                        <Text style={styles.eventLinkBtnText}>{t('home.viewEvent')} →</Text>
                    </TouchableOpacity>
                </View>
            ) : null}

            <View style={{ height: 30 }} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        padding: 20, borderRadius: 12, borderWidth: 1, marginBottom: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
    },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
    dateText: { fontSize: 14, fontWeight: '600' },
    divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
    sectionHeading: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
    bodyText: { fontSize: 14, lineHeight: 22 },
    eventLinkBtn: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20, marginTop: 12, alignSelf: 'flex-start' },
    eventLinkBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' }
});
