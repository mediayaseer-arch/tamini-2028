export interface VisitorRecordRow {
  visitor_id: string;
  data: Record<string, any>;
  is_online: boolean;
  is_blocked: boolean;
  is_unread: boolean;
  current_page: string | null;
  current_step: number | null;
  redirect_page: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationSettingsRow {
  id: string;
  settings: {
    blockedCardBins: string[];
    allowedCountries: string[];
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: string;
  application_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: "customer" | "professional" | "admin";
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PageViewEventRow {
  id?: number;
  page: string | null;
  visitor_id: string | null;
  event_name: string;
  metadata: Record<string, any>;
  created_at?: string;
}

export interface InsuranceApplication {
  id?: string;
  visitor_id?: string;
  [key: string]: any;
}

export interface ChatMessage {
  id?: string;
  applicationId: string;
  application_id?: string;
  senderId: string;
  sender_id?: string;
  senderName: string;
  sender_name?: string;
  senderRole: "customer" | "professional" | "admin";
  sender_role?: "customer" | "professional" | "admin";
  message: string;
  timestamp: Date | string;
  read: boolean;
}