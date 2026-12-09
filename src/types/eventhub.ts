export type OrganizationStatus = 'ACTIVE' | 'INACTIVE';
export type EventMode = 'OFFLINE' | 'ONLINE' | 'HYBRID';
export type RegistrationStatus = 'OPEN' | 'CLOSED' | 'CANCELLED';

export interface Organization {
  _id: string;
  organizationName: string;
  email: string;
  phone: string;
  logo: string;
  description: string;
  status: OrganizationStatus;
  createdAt: string;
  updatedAt: string;
}

export type LandingSectionType =
  | 'about'
  | 'highlights'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faq'
  | 'contact'
  | 'gallery'
  | 'custom';

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  speaker?: string;
  description?: string;
}

export interface SpeakerItem {
  id: string;
  name: string;
  role: string;
  company: string;
  bio: string;
  photo?: string;
}

export interface SponsorItem {
  id: string;
  name: string;
  tier: string;
  website?: string;
  logo?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface HighlightItem {
  id: string;
  title: string;
  description: string;
}

export interface LandingPageSection {
  id: string;
  type: LandingSectionType;
  title: string;
  subtitle?: string;
  visible: boolean;
  order: number;
  body?: string;
  highlights?: HighlightItem[];
  schedule?: ScheduleItem[];
  speakers?: SpeakerItem[];
  sponsors?: SponsorItem[];
  faqs?: FaqItem[];
  venueDetails?: {
    name: string;
    address: string;
    directions?: string;
    onlineLinkNote?: string;
  };
  contactDetails?: {
    email: string;
    phone: string;
    website?: string;
    notes?: string;
  };
  galleryImages?: string[];
}

export interface ThemeConfiguration {
  template: 'modern-summit' | 'editorial-minimal' | 'bold-conference';
  primaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: 'Plus Jakarta Sans' | 'DM Sans' | 'Georgia, serif';
  heroStyle: 'split' | 'full-bleed' | 'centered';
  heroHeading: string;
  heroSubheading: string;
  ctaLabel: string;
}

export interface EventDocument {
  _id: string;
  organizationId: string;
  organizationName?: string;
  eventName: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  eventMode: EventMode;
  organizerDetails: string;
  contactInformation: {
    email: string;
    phone: string;
    website?: string;
  };
  banner: string;
  logo: string;
  galleryImages: string[];
  promoVideoUrl: string;
  landingPageSections: LandingPageSection[];
  themeConfiguration: ThemeConfiguration;
  published: boolean;
  registrationStatus: RegistrationStatus;
  registrationStartDate: string;
  registrationEndDate: string;
  maximumCapacity: number;
  takenDownByAdmin?: boolean;
  takedownReason?: string;
  createdAt: string;
  updatedAt: string;
  // Computed summary fields returned by API
  totalRegistrations?: number;
  remainingSeats?: number;
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file';

export interface FormField {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  order: number;
}

export interface RegistrationFormDocument {
  _id: string;
  eventId: string;
  fields: FormField[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketCategoryDocument {
  _id: string;
  eventId: string;
  categoryName: string;
  description: string;
  totalQuantity: number;
  registeredQuantity: number;
  remainingQuantity?: number;
}

export interface RegistrationDocument {
  _id: string;
  registrationId: string;
  eventId: string;
  eventName?: string;
  eventSlug?: string;
  organizationId: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  participantDetails: Record<string, string | number | boolean | string[]>;
  registrationDate: string;
  status: 'CONFIRMED' | 'CANCELLED';
  qrCodeDataUrl?: string;
  emailDelivery?: {
    sent: boolean;
    mode: 'smtp' | 'preview';
    recipient: string;
    timestamp: string;
    messageId?: string;
  };
}

export interface DashboardStats {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEventsCount: number;
  pastEventsCount: number;
  upcomingEvents: EventDocument[];
  pastEvents: EventDocument[];
  recentRegistrations: RegistrationDocument[];
  registrationsByDate: Array<{ date: string; count: number }>;
  registrationsByEvent: Array<{ eventName: string; registrations: number; capacity: number }>;
}

export interface EventStats {
  totalRegistrations: number;
  maximumCapacity: number;
  remainingSeats: number;
  registrationsByTicket: Array<{
    ticketCategoryId: string;
    categoryName: string;
    totalQuantity: number;
    registeredQuantity: number;
    remainingQuantity: number;
  }>;
  registrationsOverTime: Array<{ date: string; count: number }>;
}

export interface AdminDocument {
  _id: string;
  name: string;
  email: string;
  role: 'ADMIN';
  active: boolean;
  createdAt: string;
}

export interface AdminPlatformStats {
  totalOrganizations: number;
  activeOrganizations: number;
  totalEvents: number;
  publishedEvents: number;
  totalRegistrations: number;
  registrationsByDate: Array<{ date: string; count: number }>;
}
