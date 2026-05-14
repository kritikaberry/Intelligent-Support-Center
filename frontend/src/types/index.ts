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

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'support_manager' | 'support_member';
}

export interface Ticket {
  id: string;
  createdAt: string;
  updatedAt: string;
  customerEmail: string;
  customerName?: string;
  subject: string;
  description: string;
  communicationSource: 'email' | 'call';
  sentimentScore: number;
  sentimentCategory: SentimentCategory;
  urgencyLevel: UrgencyLevel;
  priority: Priority;
  category: TicketCategory;
  region: string;
  assignedTo?: string;
  assignedAt?: string;
  status: TicketStatus;
  isStale: boolean;
  needsFollowUp: boolean;
  lastResponseAt?: string;
  lastCustomerReplyAt?: string;
  closedAt?: string;
  slaDeadline: string;
  slaMet?: boolean;
  responseTime?: number;
  resolutionTime?: number;
  tags: string[];
  relatedTickets: string[];
  needsReview: boolean;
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
  avgResponseTime: number;
  avgResolutionTime: number;
  ticketsByPriority: Record<string, number>;
  ticketsByCategory: Record<string, number>;
  ticketsByRegion: Record<string, number>;
  updatedAt: string;
}

export interface TrendPoint {
  timestamp: string;
  granularity: 'day' | 'week';
  metric: string;
  value: number;
  dimensions: Record<string, string>;
  isSpike?: boolean;
}

export interface FeatureLaunch {
  id: string;
  name: string;
  launchDate: string;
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
  recentCount: number;
  category: TicketCategory;
  firstSeen: string;
  lastSeen: string;
  isTrending: boolean;
}

export interface BugReport {
  key: string;
  bugDescription: string;
  affectedFeature: string;
  frequency: number;
  ticketIds: string[];
  firstReported: string;
  lastReported: string;
  isCritical: boolean;
  avgSentiment: number;
}

export interface FrictionScore {
  feature: string;
  ticketCount: number;
  avgSentiment: number;
  score: number;
}

export interface FrictionResponse {
  scores: FrictionScore[];
  negativeByCategory: Record<string, number>;
}

export interface StaleTicketRow {
  id: string;
  subject: string;
  assignedTo?: string;
  assignee: string | null;
  priority: Priority;
  category: TicketCategory;
  region: string;
  createdAt: string;
  elapsedHours: number;
}

export interface PendingReplyRow {
  id: string;
  subject: string;
  assignedTo?: string;
  assignee: string | null;
  priority: Priority;
  category: TicketCategory;
  region: string;
  lastResponseAt?: string;
  hoursSinceResponse: number;
  needsFollowUp: boolean;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  type: 'ticket_assigned' | 'ticket_stale' | 'customer_reply' | 'priority_escalated';
  ticketId: string;
  channels: ('email' | 'in_app')[];
  priority: 'normal' | 'urgent';
  message: string;
  createdAt: string;
  status: 'queued' | 'sent' | 'failed' | 'dead_letter';
  attempts: number;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  expertise: TicketCategory[];
  regions: string[];
  currentWorkload: number;
  maxWorkload: number;
  available: boolean;
}
