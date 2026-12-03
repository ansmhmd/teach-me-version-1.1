export type Role = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  email?: string;
  role: Role;
  profile?: Profile;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  role: Role;
  avatar_url?: string;
  phone?: string;
  bio?: string;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface Tutor {
  id: string;
  user_id: string;
  name: string;
  name_ar: string;
  bio: string;
  bio_ar: string;
  subjects: string[];
  hourly_rate: number;
  rating: number;
  review_count: number;
  experience_years: number;
  languages: string[];
  avatar_url?: string;
  video_url?: string;
  is_online: boolean;
  is_verified: boolean;
  featured: boolean;
  category: string;
  schedules?: Schedule[];
  created_at: string;
  updated_at: string;
}

export interface Schedule {
  id: string;
  tutor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface Course {
  id: string;
  title: string;
  title_ar: string;
  description: string;
  description_ar: string;
  tutor_id: string;
  tutor_name?: string;
  date: string;
  time: string;
  duration: string;
  price: number;
  max_students: number;
  seats_left: number;
  is_published: boolean;
  zoom_url: string;
  category: string;
  sections?: CourseSection[];
  created_at: string;
  updated_at: string;
}

export interface CourseSection {
  id: string;
  course_id: string;
  title: string;
  title_ar: string;
  sort_order: number;
  materials?: CourseMaterial[];
}

export interface CourseMaterial {
  id: string;
  section_id: string;
  title: string;
  type: 'pdf' | 'video' | 'audio' | 'document' | 'link' | 'image';
  storage_path: string;
  file_url?: string;
  duration_minutes?: number;
  sort_order: number;
  is_free_preview: boolean;
}

export interface Booking {
  id: string;
  student_id: string;
  tutor_id: string;
  course_id?: string;
  date: string;
  start_time: string;
  duration_minutes: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  total_price: number;
  notes?: string;
  zoom_url?: string;
  resource_id?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  student_id: string;
  amount: number;
  method: 'ccp' | 'baridimob' | 'chargily';
  transaction_id?: string;
  receipt_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  student_id: string;
  tutor_id: string;
  subject: string;
  question: string;
  answer?: string;
  is_answered: boolean;
  created_at: string;
  answered_at?: string;
}

export interface CourseQuestion {
  id: string;
  course_id: string;
  student_id: string;
  question: string;
  answer?: string;
  is_answered: boolean;
  created_at: string;
  answered_at?: string;
}

export interface Review {
  id: string;
  booking_id: string;
  student_id: string;
  tutor_id: string;
  course_id?: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  student_id: string;
  course_id: string;
  created_at: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  course_id: string;
  tutor_id: string;
  unit_price: number;
  quantity: number;
  booking_date?: string;
  start_time?: string;
  created_at: string;
  courses?: Course;
  tutors?: Tutor;
}

export interface Cart {
  id: string | null;
  items: CartItem[];
  count: number;
  total: number;
}

export interface Certificate {
  id: string;
  booking_id: string;
  student_id: string;
  course_id?: string;
  certificate_url: string;
  issued_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  title_ar: string;
  message: string;
  message_ar: string;
  type: string;
  read: boolean;
  created_at: string;
}

export type Language = 'ar' | 'fr' | 'en';

export interface UserSettings {
  user_id: string;
  language: Language;
  notifications_enabled: boolean;
  dark_mode: boolean;
  updated_at: string;
}

export interface PaginationMeta {
  total?: number;
  page?: number;
  limit: number;
  totalPages?: number;
  hasNextPage: boolean;
  hasPreviousPage?: boolean;
  nextCursor?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string;
  actor_email?: string;
  actor_ip?: string;
  action: string;
  target_type: string;
  target_id?: string;
  before_state?: Record<string, unknown>;
  after_state?: Record<string, unknown>;
  reason?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  label: string;
  description?: string;
  is_enabled: boolean;
  rollout_percentage: number;
  target_roles: string[];
  config: Record<string, unknown>;
  created_by?: string;
  updated_by?: string;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  user_id?: string;
  source: 'in_app' | 'email' | 'store_review';
  category: 'bug' | 'billing' | 'feature_request' | 'account' | 'other';
  subject: string;
  description: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assigned_to?: string;
  related_code_section?: string;
  created_at: string;
  updated_at: string;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id?: string;
  is_internal: boolean;
  message: string;
  created_at: string;
}

export interface AppVersion {
  id: string;
  version: string;
  build_number: number;
  platform: 'ios' | 'android' | 'web';
  is_active: boolean;
  is_force_update: boolean;
  release_notes?: string;
  released_at: string;
  created_by?: string;
}

export interface Resource {
  id: string;
  title: string;
  description?: string;
  type: 'book' | 'pdf' | 'audio' | 'video' | 'document' | 'other';
  category?: string;
  age_min?: number;
  age_max?: number;
  storage_path: string;
  file_url?: string;
  thumbnail_url?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  student_id: string;
  tutor_id: string;
  course_id?: string;
  rating: number;
  comment?: string;
  is_hidden: boolean;
  hidden_reason?: string;
  hidden_by?: string;
  created_at: string;
  profiles?: { full_name: string; avatar_url?: string };
}

export interface AdminStats {
  totalUsers: number;
  totalTutors: number;
  totalCourses: number;
  totalBookings: number;
  totalRevenue: number;
  pendingPayments: number;
  activeBookings: number;
}

export interface Conversation {
  id: string;
  student_id: string;
  tutor_id: string;
  created_at: string;
  updated_at: string;
  student_profile?: { user_id: string; full_name: string; avatar_url?: string };
  tutor_profile?: { user_id: string; full_name: string; avatar_url?: string };
  last_message?: { id: string; content: string; created_at: string; sender_id: string; is_read: boolean };
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}
