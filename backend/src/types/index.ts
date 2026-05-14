export type CommunicationSource = 'email' | 'call';

export type SentimentCategory = 'Positive' | 'Neutral' | 'Negative';
export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type Priority = 'P1' | 'P2' | 'P3' | 'P4';
export type TicketCategory =
  | 'Bug'
  | 'Feature Request'
  | 'Question'
  | 'Technical Issue'
  | 'Billing'
  | 'Other';
export type TicketStatus = 'active' | 'pending_reply' | 'stale' | 'closed';

export interface SupportCommunication {
  id: string;
  source: CommunicationSource;
  timestamp: Date;
  customerEmail: string;
  customerName?: string;
  subject: string;
  content: string;
  metadata: Record<string, unknown>;
}

export interface TriageResult {
  sentimentScore: number;
  sentimentCategory: SentimentCategory;
  urgencyLevel: UrgencyLevel;
  priority: Priority;
  category: TicketCategory;
  region: string;
  needsReview: boolean;
}

export interface Ticket {
  id: string;
  createdAt: Date;
  updatedAt: Date;

  // Customer
  customerEmail: string;
  customerName?: string;

  // Content
  subject: string;
  description: string;
  communicationSource: CommunicationSource;

  // Triage
  sentimentScore: number;
  sentimentCategory: SentimentCategory;
  urgencyLevel: UrgencyLevel;
  priority: Priority;
  category: TicketCategory;
  region: string;

  // Assignment
  assignedTo?: string;
  assignedAt?: Date;

  // Status
  status: TicketStatus;
  isStale: boolean;
  needsFollowUp: boolean;
  lastResponseAt?: Date;
  lastCustomerReplyAt?: Date;
  closedAt?: Date;

  // SLA
  slaDeadline: Date;
  slaMet?: boolean;
  responseTime?: number; // ms
  resolutionTime?: number; // ms

  // Metadata
  tags: string[];
  relatedTickets: string[];
  needsReview: boolean;
}

export type TicketEventType =
  | 'created'
  | 'assigned'
  | 'responded'
  | 'customer_replied'
  | 'escalated'
  | 'closed'
  | 'marked_stale'
  | 'reopened';

export interface TicketEvent {
  id: string;
  ticketId: string;
  timestamp: Date;
  eventType: TicketEventType;
  actorId?: string;
  actorType: 'system' | 'support_member' | 'customer';
  metadata: Record<string, unknown>;
}

export interface SupportTeamMember {
  id: string;
  name: string;
  email: string;
  expertise: TicketCategory[];
  regions: string[];
  currentWorkload: number;
  maxWorkload: number;
  available: boolean;
}

export interface Assignment {
  supportMemberId: string;
  assignedAt: Date;
  reason: string;
}

export interface RealTimeMetrics {
  activeTickets: number;
  staleTickets: number;
  pendingReply: number;
  closedToday: number;
  totalToday: number;
  slaComplianceToday: number;
  slaComplianceWeek: number;
  slaComplianceMonth: number;
  avgResponseTime: number; // ms
  avgResolutionTime: number; // ms
  ticketsByPriority: Record<string, number>;
  ticketsByCategory: Record<string, number>;
  ticketsByRegion: Record<string, number>;
  updatedAt: string;
}

export interface TrendDataPoint {
  timestamp: Date;
  granularity: 'day' | 'week';
  metric: string;
  value: number;
  dimensions: Record<string, string>;
  isSpike?: boolean;
}

export interface FeatureLaunch {
  id: string;
  name: string;
  launchDate: Date;
  description: string;
  affectedFeatures: string[];
}

export interface FeatureLaunchImpact {
  launch: FeatureLaunch;
  volumeBefore: number;
  volumeAfter: number;
  delta: number;
  percentageChange: number;
  topCategories: Array<{ category: TicketCategory; count: number }>;
}

export interface QuestionTopic {
  topic: string;
  keywords: string[];
  frequency: number;
  category: TicketCategory;
  firstSeen: Date;
  lastSeen: Date;
  isTrending: boolean;
}

export interface BugReport {
  key: string; // bugDescription + affectedFeature
  bugDescription: string;
  affectedFeature: string;
  frequency: number;
  ticketIds: string[];
  firstReported: Date;
  lastReported: Date;
  isCritical: boolean;
  avgSentiment: number;
}

export interface FrictionScore {
  feature: string;
  ticketCount: number;
  avgSentiment: number;
  score: number; // higher = more friction
}

export type NotificationType =
  | 'ticket_assigned'
  | 'ticket_stale'
  | 'customer_reply'
  | 'priority_escalated';

export interface Notification {
  id: string;
  recipientId: string;
  type: NotificationType;
  ticketId: string;
  channels: ('email' | 'in_app')[];
  priority: 'normal' | 'urgent';
  message: string;
  createdAt: Date;
  status: 'queued' | 'sent' | 'failed' | 'dead_letter';
  attempts: number;
}
