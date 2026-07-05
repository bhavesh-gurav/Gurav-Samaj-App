import React, { useState, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../../core/theme/ThemeProvider';
import { LoginScreen } from '../screens/LoginScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { CommunityScreen } from '../screens/CommunityScreen';
import { DirectoryScreen } from '../screens/DirectoryScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { DayDetailScreen } from '../screens/DayDetailScreen';
import { FestivalDetailScreen } from '../screens/FestivalDetailScreen';
import { EventDetailScreen } from '../screens/EventDetailScreen';
import { AddEventScreen } from '../screens/AddEventScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { LanguageSelectScreen } from '../screens/LanguageSelectScreen';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store';
import { useTranslation } from 'react-i18next';
import { syncDeviceLanguage } from '../../core/i18n/i18n';
import { onAuthChanged } from '../../data/firebase/authService';
import { setUserName, setUserBirthDate, clearGuestMode } from '../store/slices/appSlice';
import { getMemberProfile } from '../../data/firebase/firestoreService';

export type RootStackParamList = {
    LanguageSelect: undefined;
    Auth: undefined;
    Main: undefined;
    DayDetail: { isoDate: string };
    FestivalDetail: { festivalName: string; dateStr: string };
    EventDetail: { eventId: string };
    AddEvent: undefined;
    MemberDetail: { memberId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
    const { theme } = useTheme();
    const { t } = useTranslation();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarIcon: ({ color, size }) => {
                    let iconName: any = 'home';
                    if (route.name === 'HomeTab') iconName = 'home';
                    else if (route.name === 'CalendarTab') iconName = 'calendar-month';
                    else if (route.name === 'CommunityTab') iconName = 'account-group';
                    else if (route.name === 'DirectoryTab') iconName = 'book-open-variant';
                    else if (route.name === 'ProfileTab') iconName = 'account';
                    return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: theme.primary,
                tabBarInactiveTintColor: theme.textSecondary,
                tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
                headerStyle: { backgroundColor: theme.primary },
                headerTintColor: '#fff',
                tabBarLabelStyle: { fontSize: 11, fontWeight: 'bold' }
            })}
        >
            <Tab.Screen 
                name="HomeTab" 
                component={HomeScreen} 
                options={{ tabBarLabel: t('navigation.home'), headerTitle: t('navigation.home') }} 
            />
            <Tab.Screen 
                name="CalendarTab" 
                component={CalendarScreen} 
                options={{ tabBarLabel: t('navigation.calendar'), headerTitle: t('navigation.calendar') }} 
            />
            <Tab.Screen 
                name="CommunityTab" 
                component={CommunityScreen} 
                options={{ tabBarLabel: t('navigation.community'), headerTitle: t('navigation.community') }} 
            />
            <Tab.Screen 
                name="DirectoryTab" 
                component={DirectoryScreen} 
                options={{ tabBarLabel: t('navigation.directory'), headerTitle: t('navigation.directory') }} 
            />
            <Tab.Screen 
                name="ProfileTab" 
                component={ProfileScreen} 
                options={{ tabBarLabel: t('navigation.profile'), headerTitle: t('navigation.profile') }} 
            />
        </Tab.Navigator>
    );
};

export const RootNavigator = () => {
    const { t, i18n } = useTranslation();

    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);
    const selectedLanguage = useSelector((state: RootState) => state.app.language);
    const isGuest = useSelector((state: RootState) => state.app.isGuest);

    const dispatch = useDispatch();

    useEffect(() => {
        const unsubscribe = onAuthChanged(async (user) => {
            setIsAuthenticated(!!user);
            setAuthChecked(true);
            console.log('[Nav] Auth state:', user ? user.uid : 'signed out');
            if (user) {
                try {
                    const p = await getMemberProfile(user.uid);
                    if (p) {
                        dispatch(setUserName(p.fullName));
                        if (p.birthDate) {
                            dispatch(setUserBirthDate(p.birthDate));
                        }
                        dispatch(clearGuestMode());
                    }
                } catch (e) {
                    console.warn('[Nav] Hydration failed:', e);
                }
            }
        });
        return unsubscribe;
    }, [dispatch]);

    useEffect(() => {
        if (selectedLanguage) {
            i18n.changeLanguage(selectedLanguage);
        } else {
            syncDeviceLanguage();
        }
    }, [selectedLanguage, i18n]);

    if (!authChecked) return null;

    const showApp = isAuthenticated || isGuest;

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {!selectedLanguage ? (
                    <Stack.Screen name="LanguageSelect" component={LanguageSelectScreen} />
                ) : showApp ? (
                    <Stack.Group>
                        <Stack.Screen
                            name="Main"
                            component={MainTabs}
                        />
                        <Stack.Screen
                            name="DayDetail"
                            component={DayDetailScreen}
                            options={{ 
                                headerShown: true, 
                                title: t('dayDetail.panchangDetails'), 
                                headerStyle: { backgroundColor: '#E65100' }, 
                                headerTintColor: '#fff' 
                            }}
                        />
                        <Stack.Screen
                            name="FestivalDetail"
                            component={FestivalDetailScreen}
                            options={{ 
                                headerShown: true, 
                                title: t('dayDetail.festival'), 
                                headerStyle: { backgroundColor: '#E65100' }, 
                                headerTintColor: '#fff' 
                            }}
                        />
                        <Stack.Screen
                            name="EventDetail"
                            component={EventDetailScreen}
                            options={{ 
                                headerShown: true, 
                                title: t('event.eventDetails'), 
                                headerStyle: { backgroundColor: '#E65100' }, 
                                headerTintColor: '#fff' 
                            }}
                        />
                        <Stack.Screen
                            name="AddEvent"
                            component={AddEventScreen}
                            options={{ 
                                headerShown: true, 
                                title: t('event.title'), 
                                headerStyle: { backgroundColor: '#E65100' }, 
                                headerTintColor: '#fff' 
                            }}
                        />
                        <Stack.Screen
                            name="MemberDetail"
                            component={MemberDetailScreen}
                            options={{ 
                                headerShown: true, 
                                title: t('directory.profileDetails'), 
                                headerStyle: { backgroundColor: '#E65100' }, 
                                headerTintColor: '#fff' 
                            }}
                        />
                    </Stack.Group>
                ) : (
                    <Stack.Screen name="Auth" component={LoginScreen} />
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
};
