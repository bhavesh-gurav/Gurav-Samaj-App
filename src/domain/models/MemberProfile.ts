import { Timestamp } from 'firebase/firestore';

export interface MemberProfile {
  uid: string;
  fullName: string;
  profileImageUrl?: string | null;
  city?: string | null;
  profession?: string | null;
  about?: string | null;
  serviceCategories: string[];
  isDirectoryVisible: boolean;
  showPhoneNumber: boolean;
  showWhatsApp: boolean;
  phoneNumber?: string | null;
  isBloodDonor: boolean;
  bloodGroup?: string | null;
  isVerifiedMember: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  birthDate?: string | null;
  birthDay?: number | null;
  birthMonth?: number | null;
}

export interface ContactRequest {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}
