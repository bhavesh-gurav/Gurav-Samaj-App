import {
    collection,
    doc,
    setDoc,
    getDocs,
    deleteDoc,
    addDoc,
    Timestamp
} from 'firebase/firestore';
import { db } from './config';

export const seedFirestoreData = async (): Promise<{ success: boolean; message: string }> => {
    try {
        console.log('[Seed] Seeding database...');

        const today = new Date();
        const parseDateOffset = (days: number): Date => {
            const d = new Date(today);
            d.setDate(today.getDate() + days);
            return d;
        };

        // 1. Seed Announcements
        const announcementsCollection = collection(db, 'announcements');
        const announcementSnaps = await getDocs(announcementsCollection);
        for (const document of announcementSnaps.docs) {
            await deleteDoc(doc(db, 'announcements', document.id));
        }

        const announcementsData = [
            {
                title: 'Mahashivratri Pujan Schedule 2026',
                category: 'Religious',
                description: 'Detailed timing schedule for the four prahar Shiv Puja at Shiv Temple, Dadar. Puja starts from 6:00 PM onwards. All Samaj families are invited to register for Mahaprasad.',
                isPinned: true,
                approvalStatus: 'approved',
                createdByUserId: 'admin_user',
                publishedAt: Timestamp.now(),
                createdAt: Timestamp.now(),
            },
            {
                title: 'Higher Education Scholarship Awards',
                category: 'Education',
                description: 'Applications are invited from students of Gurav Samaj who scored above 90% in 10th or 12th grade exams. Forms need to be submitted to the local administrator before July 30.',
                isPinned: false,
                approvalStatus: 'approved',
                createdByUserId: 'admin_user',
                publishedAt: Timestamp.now(),
                createdAt: Timestamp.now(),
            },
            {
                title: 'Emergency Blood Requirement - Dadar',
                category: 'Emergency',
                description: 'Urgent need for 2 units of O+ blood group at KEM Hospital, Mumbai, for a community member. Please contact blood donor volunteers or Admin immediately.',
                isPinned: true,
                approvalStatus: 'approved',
                createdByUserId: 'admin_user',
                publishedAt: Timestamp.now(),
                createdAt: Timestamp.now(),
            },
        ];

        for (const ann of announcementsData) {
            await addDoc(collection(db, 'announcements'), ann);
        }

        // 2. Seed Events
        const eventsCollection = collection(db, 'events');
        const eventSnaps = await getDocs(eventsCollection);
        for (const document of eventSnaps.docs) {
            await deleteDoc(doc(db, 'events', document.id));
        }

        const eventsData = [
            {
                title: 'Gurav Samaj Annual Sneh Milan',
                category: 'Social Get-together',
                description: 'Join us for the yearly community gathering. Features local bhajans, recognition of student achievers, and updates on the community center building progress. Followed by lunch.',
                address: 'Dadar Community Hall, Behind Plaza Cinema',
                city: 'Mumbai',
                locationName: 'Dadar Community Hall',
                eventDate: Timestamp.fromDate(parseDateOffset(2)), // 2 days from now
                startTime: '10:00 AM',
                endTime: '03:00 PM',
                coverImageUrl: null,
                contactPersonName: 'Suresh Gurav',
                contactPhone: '9820098200',
                isContactVisible: true,
                createdByUserId: 'admin_user',
                createdByName: 'Admin Office',
                status: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            },
            {
                title: 'Panchang & Astronomical Computations Workshop',
                category: 'Educational / Cultural',
                description: 'A special workshop explaining how astronomy-engine coordinates correspond to traditional Tithi/Nakshatra calculations. Ideal for elders and youths interested in celestial science.',
                address: 'Shiv Temple Hall, Erandwane',
                city: 'Pune',
                locationName: 'Shiv Temple Hall',
                eventDate: Timestamp.fromDate(parseDateOffset(5)), // 5 days from now
                startTime: '04:00 PM',
                endTime: '06:30 PM',
                coverImageUrl: null,
                contactPersonName: 'Prof. Ramesh Gurav',
                contactPhone: '9930099300',
                isContactVisible: false,
                createdByUserId: 'admin_user',
                createdByName: 'Pune Committee',
                status: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            },
            {
                title: 'Shravani Somvar Mahapuja',
                category: 'Religious',
                description: 'Special Shravani Somvar Rudrabhishek and community prayers. Sponsorship opportunities available for individual family pujas.',
                address: 'Trimbakeshwar Temple Complex',
                city: 'Nashik',
                locationName: 'Trimbakeshwar Temple Complex',
                eventDate: Timestamp.fromDate(parseDateOffset(12)), // 12 days from now
                startTime: '06:00 AM',
                endTime: '12:00 PM',
                coverImageUrl: null,
                contactPersonName: 'Prafull Shastri',
                contactPhone: '9420094200',
                isContactVisible: true,
                createdByUserId: 'admin_user',
                createdByName: 'Nashik Trust',
                status: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            },
            {
                title: 'Under-18 Volleyball Tournament',
                category: 'Sports',
                description: 'Friendly sports match organized to promote physical fitness among community youth. Register team of 6 members.',
                address: 'Vidyapeeth Ground',
                city: 'Pune',
                locationName: 'Vidyapeeth Ground',
                eventDate: Timestamp.fromDate(parseDateOffset(18)), // 18 days from now
                startTime: '08:00 AM',
                endTime: '01:00 PM',
                coverImageUrl: null,
                contactPersonName: 'Kishor Gurav',
                contactPhone: '9510095100',
                isContactVisible: false,
                createdByUserId: 'another_user',
                createdByName: 'Kishor G.',
                status: 'pending', // Pending moderation
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
            }
        ];

        for (const evt of eventsData) {
            await addDoc(collection(db, 'events'), evt);
        }

        // 3. Seed Directory Users (memberProfiles collection)
        const memberProfilesCollection = collection(db, 'memberProfiles');
        const memberSnaps = await getDocs(memberProfilesCollection);
        for (const document of memberSnaps.docs) {
            await deleteDoc(doc(db, 'memberProfiles', document.id));
        }

        const mockUsers = [
            {
                uid: 'mock_member_1',
                phoneNumber: '9876543210',
                fullName: 'Bhavesh Gurav',
                birthDate: '1995-10-15',
                birthDay: 15,
                birthMonth: 9,
                city: 'Mumbai',
                profession: 'Software Engineer',
                about: 'Full-stack mobile app developer interested in community welfare and cultural software.',
                serviceCategories: ['IT Services', 'Consulting'],
                isDirectoryVisible: true,
                showPhoneNumber: true,
                showWhatsApp: true,
                isBloodDonor: true,
                bloodGroup: 'O+',
                isVerifiedMember: true,
                approvalStatus: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            },
            {
                uid: 'mock_member_2',
                phoneNumber: '9811122233',
                fullName: 'Anjali Gurav',
                birthDate: '1988-04-20',
                birthDay: 20,
                birthMonth: 3,
                city: 'Pune',
                profession: 'Pediatrician',
                about: 'Senior child specialist at Pune General Hospital, available for medical volunteering.',
                serviceCategories: ['Healthcare'],
                isDirectoryVisible: true,
                showPhoneNumber: false,
                showWhatsApp: true,
                isBloodDonor: false,
                bloodGroup: 'A+',
                isVerifiedMember: true,
                approvalStatus: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            },
            {
                uid: 'mock_member_3',
                phoneNumber: '9422233344',
                fullName: 'Pradip Shastri Gurav',
                birthDate: '1975-08-05',
                birthDay: 5,
                birthMonth: 7,
                city: 'Nashik',
                profession: 'Traditional Temple Priest',
                about: 'Authorized temple purohit with 20+ years of experience in performing Vedokta Pujas and Kundali Reading.',
                serviceCategories: ['Religious Services', 'Astrology'],
                isDirectoryVisible: true,
                showPhoneNumber: false,
                showWhatsApp: false,
                isBloodDonor: true,
                bloodGroup: 'B+',
                isVerifiedMember: true,
                approvalStatus: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            },
            {
                uid: 'mock_member_4',
                phoneNumber: '9511122233',
                fullName: 'Sanjay Gurav',
                birthDate: '1982-12-25',
                birthDay: 25,
                birthMonth: 11,
                city: 'Mumbai',
                profession: 'Civil Contractor',
                about: 'Building contractor specializing in residential and commercial temple renovations.',
                serviceCategories: ['Construction'],
                isDirectoryVisible: true,
                showPhoneNumber: true,
                showWhatsApp: false,
                isBloodDonor: true,
                bloodGroup: 'AB+',
                isVerifiedMember: false,
                approvalStatus: 'approved',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            },
            {
                uid: 'mock_member_5',
                phoneNumber: '9600077777',
                fullName: 'Sharda Gurav',
                birthDate: '1990-06-12',
                birthDay: 12,
                birthMonth: 5,
                city: 'Pune',
                profession: 'Primary School Teacher',
                about: 'Teaching primary students since 7 years. Happy to guide children in educational queries.',
                serviceCategories: ['Tutoring'],
                isDirectoryVisible: false,
                showPhoneNumber: false,
                showWhatsApp: false,
                isBloodDonor: false,
                bloodGroup: 'O-',
                isVerifiedMember: false,
                approvalStatus: 'pending',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            }
        ];

        for (const mu of mockUsers) {
            await setDoc(doc(db, 'memberProfiles', mu.uid), mu);
        }

        // Add dummy birthday member
        const testBdayUser = {
            uid: 'mock_bday_member',
            phoneNumber: '9111122222',
            fullName: 'Prakash Gurav (Today\'s B\'day)',
            birthDate: `1985-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
            birthDay: today.getDate(),
            birthMonth: today.getMonth(),
            city: 'Mumbai',
            profession: 'Business Owner',
            about: 'Local business volunteering support services.',
            serviceCategories: ['Business Support'],
            isDirectoryVisible: true,
            showPhoneNumber: false,
            showWhatsApp: false,
            isBloodDonor: false,
            bloodGroup: null,
            isVerifiedMember: true,
            approvalStatus: 'approved',
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
        };
        await setDoc(doc(db, 'memberProfiles', testBdayUser.uid), testBdayUser);

        // 4. Save Organization contact details
        await setDoc(doc(db, 'organizationSettings', 'contactInfo'), {
            helpEmail: 'support@guravsamaj.org',
            helpPhone: '+91 22 2430 1122',
            aboutUs: 'Gurav Samaj Central Trust is established to support community development, run education scholarship schemes, maintain the regional Panchangs, and provide emergency relief to members.',
            address: 'Gurav Samaj Bhavan, 2nd Floor, Senapati Bapat Marg, Dadar West, Mumbai, Maharashtra 400028'
        });

        console.log('[Seed] Seeding completed successfully!');
        return { success: true, message: 'Firestore mock database seeded successfully!' };
    } catch (e: any) {
        console.error('[Seed] Database seeding failed:', e);
        return { success: false, message: e?.message || 'Database seeding failed.' };
    }
};
