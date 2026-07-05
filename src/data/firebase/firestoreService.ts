import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    addDoc,
    updateDoc,
    deleteDoc,
    Timestamp,
    limit
} from 'firebase/firestore';
import { db } from './config';
import { CommunityEvent, EventStatus } from '../../domain/models/Event';
import { MemberProfile, ContactRequest } from '../../domain/models/MemberProfile';

// ────────────────────────────────────────────────
// User / Member Profile Operations
// ────────────────────────────────────────────────

/**
 * Normalises raw firestore data into a type-safe MemberProfile document,
 * ensuring no undefined properties exist and supplying default fallbacks.
 */
export const mapDocumentToMemberProfile = (uid: string, data: any): MemberProfile => {
    return {
        uid: uid,
        fullName: data.fullName || 'Unknown Member',
        profileImageUrl: data.profileImageUrl || null,
        city: data.city || null,
        profession: data.profession || null,
        about: data.about || null,
        serviceCategories: Array.isArray(data.serviceCategories) ? data.serviceCategories : [],
        isDirectoryVisible: !!data.isDirectoryVisible,
        showPhoneNumber: !!data.showPhoneNumber,
        showWhatsApp: !!data.showWhatsApp,
        phoneNumber: data.phoneNumber || data.mobileNumber || null,
        isBloodDonor: !!data.isBloodDonor,
        bloodGroup: data.bloodGroup || null,
        isVerifiedMember: !!data.isVerifiedMember,
        approvalStatus: data.approvalStatus || 'pending',
        createdAt: data.createdAt || Timestamp.now(),
        updatedAt: data.updatedAt || Timestamp.now(),
        birthDate: data.birthDate || null,
        birthDay: typeof data.birthDay === 'number' ? data.birthDay : null,
        birthMonth: typeof data.birthMonth === 'number' ? data.birthMonth : null,
    };
};

export const saveMemberProfile = async (
    uid: string,
    profileData: Partial<Omit<MemberProfile, 'uid' | 'createdAt'>>
): Promise<void> => {
    if (!uid) throw new Error('Cannot save profile: User UID is required.');

    const docRef = doc(db, 'memberProfiles', uid);
    const snap = await getDoc(docRef);

    const normalised: Record<string, any> = {};
    
    // Explicitly convert undefined/empty strings to null to prevent Firestore crashes
    Object.keys(profileData).forEach((key) => {
        const val = (profileData as any)[key];
        if (val === undefined) {
            normalised[key] = null;
        } else if (typeof val === 'string' && val.trim() === '') {
            normalised[key] = null;
        } else {
            normalised[key] = val;
        }
    });

    if (profileData.birthDate) {
        const bd = new Date(profileData.birthDate);
        if (!isNaN(bd.getTime())) {
            normalised.birthDay = bd.getDate();
            normalised.birthMonth = bd.getMonth();
        }
    }

    const payload = {
        uid,
        ...normalised,
        updatedAt: Timestamp.now(),
        createdAt: snap.exists() ? (snap.data()?.createdAt || Timestamp.now()) : Timestamp.now(),
    };

    await setDoc(docRef, payload, { merge: true });
};

export const getMemberProfile = async (uid: string): Promise<MemberProfile | null> => {
    if (!uid) return null;
    const snap = await getDoc(doc(db, 'memberProfiles', uid));
    if (snap.exists()) {
        return mapDocumentToMemberProfile(uid, snap.data());
    }
    return null;
};

export const getApprovedDirectoryProfiles = async (): Promise<MemberProfile[]> => {
    const q = query(
        collection(db, 'memberProfiles'),
        where('approvalStatus', '==', 'approved'),
        where('isDirectoryVisible', '==', true),
        orderBy('fullName', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => mapDocumentToMemberProfile(d.id, d.data()));
};

export const searchDirectoryProfiles = async (params: {
    queryText?: string;
    city?: string;
    profession?: string;
    isBloodDonorOnly?: boolean;
    bloodGroup?: string;
}): Promise<MemberProfile[]> => {
    let q = query(
        collection(db, 'memberProfiles'),
        where('approvalStatus', '==', 'approved'),
        where('isDirectoryVisible', '==', true)
    );

    if (params.city) {
        q = query(q, where('city', '==', params.city));
    }
    if (params.isBloodDonorOnly) {
        q = query(q, where('isBloodDonor', '==', true));
    }
    if (params.bloodGroup) {
        q = query(q, where('bloodGroup', '==', params.bloodGroup));
    }

    const snap = await getDocs(q);
    let list = snap.docs.map(d => mapDocumentToMemberProfile(d.id, d.data()));

    // Client-side text search (name/profession/categories) to bypass complex backend indexes
    if (params.queryText) {
        const text = params.queryText.toLowerCase().trim();
        list = list.filter(item => 
            item.fullName.toLowerCase().includes(text) ||
            (item.profession && item.profession.toLowerCase().includes(text)) ||
            item.serviceCategories.some(cat => cat.toLowerCase().includes(text))
        );
    }

    if (params.profession && !params.queryText) {
        const prof = params.profession.toLowerCase().trim();
        list = list.filter(item => item.profession && item.profession.toLowerCase().includes(prof));
    }

    // Sort client-side alphabetically
    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
};

export const getTodaysBirthdays = async (): Promise<MemberProfile[]> => {
    const today = new Date();
    const q = query(
        collection(db, 'memberProfiles'),
        where('birthMonth', '==', today.getMonth()),
        where('birthDay', '==', today.getDate()),
        where('approvalStatus', '==', 'approved'),
        where('isDirectoryVisible', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => mapDocumentToMemberProfile(d.id, d.data()));
};

// ────────────────────────────────────────────────
// Event Repository / Operations
// ────────────────────────────────────────────────

export const mapDocumentToCommunityEvent = (id: string, data: any): CommunityEvent => {
    return {
        id: id,
        title: data.title || data.eventName || 'Unnamed Event',
        category: data.category || 'General',
        description: data.description || 'No description provided.',
        eventDate: data.eventDate || Timestamp.now(),
        startTime: data.startTime || '10:00 AM',
        endTime: data.endTime || null,
        locationName: data.locationName || data.city || 'Samaj Kendra',
        address: data.address || '',
        city: data.city || '',
        coverImageUrl: data.coverImageUrl || null,
        contactPersonName: data.contactPersonName || '',
        contactPhone: data.contactPhone || data.contactNumber || null,
        isContactVisible: data.isContactVisible !== undefined ? !!data.isContactVisible : !!data.showContactNumberToAll,
        status: data.status || data.approvalStatus || 'pending',
        rejectionReason: data.rejectionReason || null,
        createdByUserId: data.createdByUserId || 'unknown',
        createdByName: data.createdByName || 'Member',
        createdAt: data.createdAt || Timestamp.now(),
        updatedAt: data.updatedAt || Timestamp.now(),
        approvedByUserId: data.approvedByUserId || null,
        approvedAt: data.approvedAt || null
    };
};

export const createEvent = async (
    eventInput: Omit<CommunityEvent, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
    const normalised: Record<string, any> = {};

    // Clear undefined and clean inputs to null before writing
    Object.keys(eventInput).forEach((key) => {
        const val = (eventInput as any)[key];
        if (val === undefined) {
            normalised[key] = null;
        } else if (typeof val === 'string' && val.trim() === '') {
            normalised[key] = null;
        } else {
            normalised[key] = val;
        }
    });

    const payload = {
        ...normalised,
        status: 'pending', // Force status pending
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
    };

    const docRef = await addDoc(collection(db, 'events'), payload);
    return docRef.id;
};

export const getApprovedUpcomingEvents = async (): Promise<CommunityEvent[]> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startTimestamp = Timestamp.fromDate(today);

    const q = query(
        collection(db, 'events'),
        where('status', '==', 'approved'),
        where('eventDate', '>=', startTimestamp),
        orderBy('eventDate', 'asc')
    );
    try {
        const snap = await getDocs(q);
        return snap.docs.map(d => mapDocumentToCommunityEvent(d.id, d.data()));
    } catch (e) {
        console.warn('Events fetch fail, executing basic query fallback', e);
        // Fallback for missing compound index
        const qBasic = query(
            collection(db, 'events'),
            where('status', '==', 'approved')
        );
        const snap = await getDocs(qBasic);
        const list = snap.docs.map(d => mapDocumentToCommunityEvent(d.id, d.data()));
        return list
            .filter(item => item.eventDate.seconds >= startTimestamp.seconds)
            .sort((a, b) => a.eventDate.seconds - b.eventDate.seconds);
    }
};

export const getEventsForDate = async (date: Date): Promise<CommunityEvent[]> => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const q = query(
        collection(db, 'events'),
        where('status', '==', 'approved'),
        where('eventDate', '>=', Timestamp.fromDate(start)),
        where('eventDate', '<=', Timestamp.fromDate(end))
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => mapDocumentToCommunityEvent(d.id, d.data()));
};

export const getMyEvents = async (userId: string): Promise<CommunityEvent[]> => {
    const q = query(
        collection(db, 'events'),
        where('createdByUserId', '==', userId),
        orderBy('createdAt', 'desc')
    );
    try {
        const snap = await getDocs(q);
        return snap.docs.map(d => mapDocumentToCommunityEvent(d.id, d.data()));
    } catch (e) {
        console.warn('My Events index missing, returning fallback sorting', e);
        const qBasic = query(
            collection(db, 'events'),
            where('createdByUserId', '==', userId)
        );
        const snap = await getDocs(qBasic);
        return snap.docs
            .map(d => mapDocumentToCommunityEvent(d.id, d.data()))
            .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);
    }
};

export const updateOwnPendingEvent = async (
    eventId: string,
    eventInput: Partial<Omit<CommunityEvent, 'id' | 'createdAt' | 'status'>>
): Promise<void> => {
    const docRef = doc(db, 'events', eventId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Event does not exist.');
    
    const data = snap.data();
    if (data.status !== 'pending') {
        throw new Error('You can only modify pending events.');
    }

    const normalised: Record<string, any> = {};
    Object.keys(eventInput).forEach((key) => {
        const val = (eventInput as any)[key];
        if (val === undefined) {
            normalised[key] = null;
        } else if (typeof val === 'string' && val.trim() === '') {
            normalised[key] = null;
        } else {
            normalised[key] = val;
        }
    });

    await updateDoc(docRef, {
        ...normalised,
        updatedAt: Timestamp.now()
    });
};

export const deleteOwnPendingEvent = async (eventId: string): Promise<void> => {
    const docRef = doc(db, 'events', eventId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Event does not exist.');
    
    const data = snap.data();
    if (data.status !== 'pending') {
        throw new Error('You can only delete pending events.');
    }

    await deleteDoc(docRef);
};

export const approveEvent = async (eventId: string, adminUserId: string): Promise<void> => {
    await updateDoc(doc(db, 'events', eventId), {
        status: 'approved',
        approvedByUserId: adminUserId,
        approvedAt: Timestamp.now(),
        updatedAt: Timestamp.now()
    });
};

export const rejectEvent = async (eventId: string, adminUserId: string, reason: string): Promise<void> => {
    await updateDoc(doc(db, 'events', eventId), {
        status: 'rejected',
        rejectionReason: reason,
        approvedByUserId: adminUserId,
        approvedAt: Timestamp.now(),
        updatedAt: Timestamp.now()
    });
};

// ────────────────────────────────────────────────
// Event RSVPs & Requests Operations
// ────────────────────────────────────────────────

export interface EventRsvp {
    id: string; // eventId_userId
    eventId: string;
    userId: string;
    userName: string;
    status: 'going' | 'interested' | 'cannot_attend';
    updatedAt: Timestamp;
}

export const getEventRsvps = async (eventId: string): Promise<EventRsvp[]> => {
    const q = query(collection(db, 'eventRsvps'), where('eventId', '==', eventId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EventRsvp);
};

export const getUserRsvps = async (userId: string): Promise<EventRsvp[]> => {
    const q = query(collection(db, 'eventRsvps'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EventRsvp);
};

export const submitEventRsvp = async (
    eventId: string,
    userId: string,
    userName: string,
    status: 'going' | 'interested' | 'cannot_attend'
): Promise<void> => {
    const rsvpId = `${eventId}_${userId}`;
    const rsvp: EventRsvp = {
        id: rsvpId,
        eventId,
        userId,
        userName,
        status,
        updatedAt: Timestamp.now()
    };
    await setDoc(doc(db, 'eventRsvps', rsvpId), rsvp);
};

// ────────────────────────────────────────────────
// Contact Requests Operations
// ────────────────────────────────────────────────

export const createContactRequest = async (
    senderId: string,
    senderName: string,
    receiverId: string,
    receiverName: string
): Promise<string> => {
    const requestId = `${senderId}_${receiverId}`;
    const docRef = doc(db, 'contactRequests', requestId);
    const snap = await getDoc(docRef);

    if (snap.exists() && snap.data().status === 'pending') {
        throw new Error('A contact request is already pending between you.');
    }

    const req: ContactRequest = {
        id: requestId,
        senderId,
        senderName,
        receiverId,
        receiverName,
        status: 'pending',
        createdAt: Timestamp.now()
    };
    await setDoc(docRef, req);
    return requestId;
};

export const getContactRequestsForUser = async (userId: string): Promise<{
    sent: ContactRequest[];
    received: ContactRequest[];
}> => {
    const qSent = query(collection(db, 'contactRequests'), where('senderId', '==', userId));
    const qRecv = query(collection(db, 'contactRequests'), where('receiverId', '==', userId));
    
    const [snapSent, snapRecv] = await Promise.all([
        getDocs(qSent),
        getDocs(qRecv)
    ]);
    
    return {
        sent: snapSent.docs.map(d => d.data() as ContactRequest),
        received: snapRecv.docs.map(d => d.data() as ContactRequest)
    };
};

export const updateContactRequestStatus = async (
    requestId: string,
    status: 'approved' | 'rejected'
): Promise<void> => {
    await updateDoc(doc(db, 'contactRequests', requestId), { status });
};

// ────────────────────────────────────────────────
// Content Reporting Operations
// ────────────────────────────────────────────────

export const reportContent = async (
    reportedById: string,
    contentType: 'event' | 'profile',
    contentId: string,
    reason: string
): Promise<string> => {
    const docRef = await addDoc(collection(db, 'reports'), {
        reportedById,
        contentType,
        contentId,
        reason,
        createdAt: Timestamp.now()
    });
    return docRef.id;
};

// ────────────────────────────────────────────────
// Announcements & Org Configuration
// ────────────────────────────────────────────────

export interface CommunityAnnouncement {
    id?: string;
    title: string;
    category: 'General' | 'Religious' | 'Education' | 'Emergency' | 'Meeting' | 'Achievement';
    description: string;
    isPinned: boolean;
    approvalStatus: 'pending' | 'approved' | 'rejected';
    createdByUserId: string;
    publishedAt: Timestamp;
    createdAt: Timestamp;
}

export interface AdminContactInfo {
    helpEmail: string;
    helpPhone: string;
    aboutUs: string;
    address: string;
}

export const getApprovedAnnouncements = async (): Promise<CommunityAnnouncement[]> => {
    const q = query(
        collection(db, 'announcements'),
        where('approvalStatus', '==', 'approved'),
        orderBy('isPinned', 'desc'),
        orderBy('publishedAt', 'desc')
    );
    try {
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ ...d.data(), id: d.id } as CommunityAnnouncement));
    } catch (e) {
        console.warn('Announcements fetch fail, falling back to client sorting', e);
        const qBasic = query(
            collection(db, 'announcements'),
            where('approvalStatus', '==', 'approved')
        );
        const snap = await getDocs(qBasic);
        const data = snap.docs.map((d) => ({ ...d.data(), id: d.id } as CommunityAnnouncement));
        return data.sort((a, b) => {
            if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
            return b.publishedAt.seconds - a.publishedAt.seconds;
        });
    }
};

export const createAnnouncement = async (
    announcement: Omit<CommunityAnnouncement, 'createdAt' | 'publishedAt'>
): Promise<string> => {
    const ref = await addDoc(collection(db, 'announcements'), {
        ...announcement,
        createdAt: Timestamp.now(),
        publishedAt: Timestamp.now(),
    });
    return ref.id;
};

export const getAdminContactInfo = async (): Promise<AdminContactInfo> => {
    const docRef = doc(db, 'organizationSettings', 'contactInfo');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
        return snap.data() as AdminContactInfo;
    }
    return {
        helpEmail: 'support@guravsamaj.org',
        helpPhone: '+91 22 2430 1122',
        aboutUs: 'Gurav Samaj Central Trust is established to support community development, run education scholarship schemes, maintain the regional Panchangs, and provide emergency relief to members.',
        address: 'Gurav Samaj Bhavan, 2nd Floor, Senapati Bapat Marg, Dadar West, Mumbai, Maharashtra 400028'
    };
};
