import { Timestamp } from 'firebase/firestore';

export type EventStatus = 'pending' | 'approved' | 'rejected';

export interface CommunityEvent {
  id: string;
  title: string;
  category: string;
  description: string;
  eventDate: Timestamp;
  startTime: string;
  endTime?: string | null;
  locationName: string;
  address: string;
  city: string;
  coverImageUrl?: string | null;
  contactPersonName: string;
  contactPhone?: string | null;
  isContactVisible: boolean;
  status: EventStatus;
  rejectionReason?: string | null;
  createdByUserId: string;
  createdByName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  approvedByUserId?: string | null;
  approvedAt?: Timestamp | null;
}
