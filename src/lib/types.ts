export type Role = 'student' | 'president' | 'vice_president' | 'supervisor';
export type Department = 'ee' | 'bmet';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  department: Department;
  roll_number: string | null;
  session: string | null;
  designation: string | null;
  cnic_token?: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface PublicProfile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  department: Department;
  roll_number: string | null;
  session: string | null;
  designation: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface SocietyEvent {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: 'pending' | 'upcoming' | 'live' | 'completed';
  event_date: string | null;
  event_time: string | null;
  venue: string | null;
  poster_url: string | null;
  banner_url: string | null;
  chief_guest_name: string | null;
  chief_guest_title: string | null;
  chief_guest_photo: string | null;
  is_flagship: boolean;
  whatsapp_text: string | null;
  created_by: string | null;
  created_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  created_at: string;
}

export interface BudgetTransaction {
  id: string;
  kind: 'income' | 'expense';
  title: string;
  amount_pkr: number;
  category: string | null;
  event_id: string | null;
  created_by: string | null;
  created_at: string;
}

export interface GalleryPhoto {
  id: string;
  event_id: string | null;
  storage_path: string;
  caption: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface LeaderMember {
  id: string;
  full_name: string;
  role_title: string;
  department: string | null;
  tier: 'supervisor' | 'core_2024' | 'junior_2025' | 'junior_2026' | 'finance' | 'secretariat' | 'production';
  sort_order: number;
  photo_url: string | null;
  created_at: string;
}

export interface SupervisorRemark {
  id: string;
  body: string;
  author_id: string | null;
  created_at: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  student: 'Student',
  president: 'President',
  vice_president: 'Vice President',
  supervisor: 'Faculty Supervisor',
};

export const DEPT_LABELS: Record<Department, string> = {
  ee: 'Electrical Engineering',
  bmet: 'Biomedical Engineering Technology',
};
