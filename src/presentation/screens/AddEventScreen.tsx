import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    Alert, ScrollView, ActivityIndicator, Switch
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { createEvent } from '../../data/firebase/firestoreService';
import { RootState } from '../store';
import { getCurrentUser } from '../../data/firebase/authService';
import { Timestamp } from 'firebase/firestore';
import { clearGuestMode } from '../store/slices/appSlice';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export const AddEventScreen = () => {
    const { theme } = useTheme();
    const { t } = useTranslation();
    const navigation = useNavigation();
    const dispatch = useDispatch();
    
    const isGuest = useSelector((state: RootState) => state.app.isGuest);
    const userName = useSelector((state: RootState) => state.app.userName) || 'Member';

    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('General');
    const [description, setDescription] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [eventDate, setEventDate] = useState<Date | null>(null);
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [coverImageUrl, setCoverImageUrl] = useState('');
    const [contactPersonName, setContactPersonName] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [isContactVisible, setIsContactVisible] = useState(false);
    
    // UI states
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const onDateChange = (_event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) {
            setEventDate(selectedDate);
        }
    };

    const handleLoginRedirect = () => {
        dispatch(clearGuestMode());
    };

    const handleSubmit = async () => {
        const user = getCurrentUser();
        if (!user || isGuest) {
            Alert.alert('Authentication Required', 'Please sign in to submit a community event.');
            return;
        }

        if (!title.trim()) {
            Alert.alert('', t('event.nameRequired'));
            return;
        }
        if (!address.trim()) {
            Alert.alert('', t('event.addressRequired'));
            return;
        }
        if (!city.trim()) {
            Alert.alert('', t('event.cityRequired'));
            return;
        }
        if (!eventDate || isNaN(eventDate.getTime())) {
            Alert.alert('', t('event.dateRequired'));
            return;
        }
        
        // Optional mobile validation: validate if entered
        if (contactPhone.trim() && !/^[6-9]\d{9}$/.test(contactPhone.trim())) {
            Alert.alert('', 'Please enter a valid 10-digit Indian mobile number.');
            return;
        }

        setSubmitting(true);
        try {
            const authorName = userName || 'Samaj Member';

            await createEvent({
                title: title.trim(),
                category: category.trim(),
                description: description.trim(),
                address: address.trim(),
                city: city.trim(),
                eventDate: Timestamp.fromDate(eventDate),
                startTime: startTime.trim() || '10:00 AM',
                endTime: endTime.trim() ? endTime.trim() : null,
                coverImageUrl: coverImageUrl.trim() ? coverImageUrl.trim() : null,
                contactPersonName: contactPersonName.trim() || authorName,
                contactPhone: contactPhone.trim() ? contactPhone.trim() : null,
                isContactVisible: isContactVisible,
                status: 'pending',
                createdByUserId: user.uid,
                createdByName: authorName
            });

            // Reset form fields
            setTitle('');
            setDescription('');
            setAddress('');
            setCity('');
            setEventDate(null);
            setStartTime('');
            setEndTime('');
            setCoverImageUrl('');
            setContactPersonName('');
            setContactPhone('');
            setIsContactVisible(false);

            Alert.alert(
                'Submitted / सादर केले',
                'Your event has been submitted for admin approval.',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
        } catch (e: any) {
            console.error('[Event] Create error details:', e);
            Alert.alert('Error', 'Failed to submit event. Please check your network and try again.');
        } finally {
            setSubmitting(false);
        }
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
                        You must log in to submit events to the Gurav Samaj community.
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

    const renderInput = (
        label: string,
        value: string,
        onChangeText: (s: string) => void,
        placeholder = '',
        multiline = false,
        keyboardType: 'default' | 'phone-pad' = 'default'
    ) => (
        <View style={styles.fieldContainer}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
            <TextInput
                style={[
                    styles.input,
                    multiline && styles.multilineInput,
                    { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                multiline={multiline}
                keyboardType={keyboardType}
                placeholderTextColor={theme.textSecondary}
            />
        </View>
    );

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 10 }]}>
                
                {renderInput(t('event.eventName'), title, setTitle, 'e.g. Bhajan Sandhya')}
                
                {/* Category Selector */}
                <View style={styles.fieldContainer}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('event.category')}</Text>
                    <View style={styles.categoryPickerRow}>
                        {['General', 'Religious', 'Education', 'Social'].map((cat) => (
                            <TouchableOpacity
                                key={cat}
                                style={[
                                    styles.catChip,
                                    { borderColor: theme.border },
                                    category === cat && { backgroundColor: theme.primary, borderColor: theme.primary }
                                ]}
                                onPress={() => setCategory(cat)}
                            >
                                <Text style={{ color: category === cat ? '#fff' : theme.textPrimary, fontSize: 12 }}>
                                    {cat}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {renderInput(t('event.description'), description, setDescription, 'Provide details...', true)}
                {renderInput(t('event.address'), address, setAddress, 'Full street address')}
                {renderInput(t('event.city'), city, setCity, 'e.g. Mumbai, Pune')}

                {/* Date Picker */}
                <View style={styles.fieldContainer}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>{t('event.date')}</Text>
                    <TouchableOpacity
                        style={[styles.input, { borderColor: theme.border, backgroundColor: theme.background, justifyContent: 'center' }]}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text style={{ color: eventDate ? theme.textPrimary : theme.textSecondary, fontSize: 16 }}>
                            {eventDate ? eventDate.toLocaleDateString() : t('profile.selectDate')}
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.rowFields}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        {renderInput(t('event.startTime'), startTime, setStartTime, '10:00 AM')}
                    </View>
                    <View style={{ flex: 1 }}>
                        {renderInput('End Time (Optional)', endTime, setEndTime, '01:00 PM')}
                    </View>
                </View>

                {renderInput('Cover Image URL (Optional)', coverImageUrl, setCoverImageUrl, 'https://example.com/image.jpg')}
                {renderInput('Contact Person Name', contactPersonName, setContactPersonName, 'e.g. Ramesh Gurav')}
                {renderInput(t('event.contactNumber'), contactPhone, setContactPhone, '10-digit number', false, 'phone-pad')}

                {/* Show phone number switch toggle */}
                <View style={styles.switchRow}>
                    <Text style={[styles.switchLabel, { color: theme.textPrimary, flex: 1 }]}>
                        {t('event.showContactToggle')}
                    </Text>
                    <Switch
                        value={isContactVisible}
                        onValueChange={setIsContactVisible}
                        trackColor={{ false: '#767577', true: theme.primary }}
                    />
                </View>

                <TouchableOpacity
                    style={[styles.submitButton, { backgroundColor: theme.primary, opacity: submitting ? 0.6 : 1 }]}
                    onPress={handleSubmit}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>{t('event.submit')}</Text>
                    )}
                </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />

            {showDatePicker && (
                <DateTimePicker
                    value={eventDate || new Date()}
                    mode="date"
                    display="default"
                    minimumDate={new Date()}
                    onChange={onDateChange}
                />
            )}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16 },
    card: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingBottom: 10, marginVertical: 10 },
    fieldContainer: { marginTop: 15 },
    label: { fontSize: 13, marginBottom: 5, fontWeight: '600' },
    input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15 },
    multilineInput: { height: 75, textAlignVertical: 'top' },
    rowFields: { flexDirection: 'row', justifyContent: 'space-between' },
    categoryPickerRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
    catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, borderWidth: 1, marginRight: 8, marginBottom: 8 },
    switchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
    switchLabel: { fontSize: 13, fontWeight: '600' },
    submitButton: { marginVertical: 25, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
    submitButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    // Guest wrapper styling
    guestContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    guestCard: { width: '100%', maxWidth: 400, borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1 },
    guestTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
    guestMessage: { fontSize: 14, textAlign: 'center', marginBottom: 25, lineHeight: 20 },
    guestButton: { width: '100%', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
    guestButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
