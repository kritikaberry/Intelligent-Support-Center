# Design Document: Intelligent Support Center

## Overview

The Intelligent Support Center is a real-time customer support automation and analytics platform that transforms unstructured support communications into actionable intelligence. The system consists of three primary subsystems:

1. **Ingestion & Triage Pipeline**: Automatically converts incoming support communications (email, calls) into structured tickets with sentiment analysis, urgency detection, and intelligent categorization
2. **Routing & Assignment Engine**: Distributes tickets to appropriate team members based on expertise, workload, and regional responsibility
3. **Analytics & Monitoring Dashboard**: Provides real-time KPIs, trend analysis, and actionable insights for support managers and product teams

The architecture emphasizes event-driven processing, real-time data flow, and separation of concerns between ticket processing logic and presentation layers.

### Key Design Principles

- **Event-Driven Architecture**: All ticket state changes trigger events that update dashboards and send notifications
- **Real-Time Processing**: Sub-30-second latency for ticket creation and triage
- **Separation of Concerns**: Clear boundaries between ingestion, triage, routing, storage, and presentation
- **Extensibility**: Plugin architecture for adding new communication channels and analysis algorithms
- **Testability**: Pure functions for business logic, enabling comprehensive property-based testing

## Architecture

### System Components

```mermaid
graph TB
    subgraph "Ingestion Layer"
        EMAIL[Email Receiver]
        CALL[Call Receiver]
        PARSER[Communication Parser]
    end
    
    subgraph "Processing Layer"
        TRIAGE[Triage Engine]
        SENTIMENT[Sentiment Analyzer]
        URGENCY[Urgency Detector]
        ROUTER[Routing Engine]
    end
    
    subgraph "Storage Layer"
        TICKETDB[(Ticket Database)]
        TRENDDB[(Trend Database)]
        CACHE[(Real-Time Cache)]
    end
    
    subgraph "Presentation Layer"
        DASHBOARD[Dashboard API]
        NOTIFIER[Notification Service]
        EXPORT[Export Service]
    end
    
    EMAIL --> PARSER
    CALL --> PARSER
    PARSER --> TRIAGE
    TRIAGE --> SENTIMENT
    TRIAGE --> URGENCY
    TRIAGE --> ROUTER
    ROUTER --> TICKETDB
    ROUTER --> CACHE
    TICKETDB --> DASHBOARD
    TRENDDB --> DASHBOARD
    CACHE --> DASHBOARD
    ROUTER --> NOTIFIER
    DASHBOARD --> EXPORT
```

### Component Responsibilities

#### Ingestion Layer

**Communication Receivers (Email, Call)**
- Monitor incoming support communications
- Extract raw content and metadata
- Forward to Communication Parser
- Technology: Email polling/webhooks, call transcription API integration

**Communication Parser**
- Extract structured data from raw communications
- Identify customer contact information
- Extract subject, description, and metadata
- Normalize data format for downstream processing

#### Processing Layer

**Triage Engine**
- Orchestrates ticket creation workflow
- Coordinates sentiment analysis and urgency detection
- Assigns priority, category, and region
- Enforces 10-second triage SLA
- Pure function design for testability

**Sentiment Analyzer**
- Analyzes communication content for emotional tone
- Calculates sentiment score (-1.0 to +1.0)
- Classifies as Positive, Neutral, or Negative
- Uses NLP techniques (keyword analysis, ML models)

**Urgency Detector**
- Identifies time-sensitive language and keywords
- Classifies urgency level (Low, Medium, High, Critical)
- Considers explicit urgency indicators and implicit context
- Maps urgency to priority levels

**Routing Engine**
- Assigns tickets to support team members
- Considers expertise, region, and current workload
- Implements load balancing algorithms
- Enforces 15-second routing SLA

#### Storage Layer

**Ticket Database**
- Persistent storage for all ticket data
- Supports queries by status, priority, category, region
- Maintains ticket history and state transitions
- Technology: PostgreSQL or similar relational database

**Trend Database**
- Time-series storage for aggregated metrics
- Optimized for range queries and aggregations
- Stores daily/weekly/monthly rollups
- Technology: TimescaleDB, InfluxDB, or similar

**Real-Time Cache**
- In-memory storage for active ticket counts
- Sub-second read latency for dashboard queries
- Invalidated on ticket state changes
- Technology: Redis or similar

#### Presentation Layer

**Dashboard API**
- REST/GraphQL API for dashboard queries
- Real-time metrics endpoints
- Trend data endpoints with filtering
- WebSocket support for live updates

**Notification Service**
- Delivers notifications via email and in-app channels
- Queues notifications for reliable delivery
- Tracks delivery status
- Technology: Message queue (RabbitMQ, SQS) + email service

**Export Service**
- Generates CSV exports of trend data
- Supports filtering and date range selection
- Enforces 10-second export SLA

## Components and Interfaces

### Core Data Flow

1. **Ticket Creation Flow**
   ```
   Communication → Parser → Triage Engine → Sentiment + Urgency → Priority Assignment → Routing Engine → Database + Cache → Notification
   ```

2. **Dashboard Query Flow**
   ```
   Dashboard Request → API → Cache (for real-time) / Database (for historical) → Response
   ```

3. **Trend Analysis Flow**
   ```
   Ticket Events → Aggregation Service → Trend Database → Dashboard API → Visualization
   ```

### Key Interfaces

#### TicketCreationService

```typescript
interface TicketCreationService {
  createTicket(communication: SupportCommunication): Promise<Ticket>
}

interface SupportCommunication {
  id: string
  source: 'email' | 'call'
  timestamp: Date
  customerEmail: string
  customerName?: string
  subject: string
  content: string
  metadata: Record<string, any>
}
```

#### TriageEngine

```typescript
interface TriageEngine {
  triageTicket(ticket: Ticket, communication: SupportCommunication): TriageResult
}

interface TriageResult {
  sentimentScore: number
  sentimentCategory: 'Positive' | 'Neutral' | 'Negative'
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical'
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  category: TicketCategory
  region: string
}

type TicketCategory = 'Bug' | 'Feature Request' | 'Question' | 'Technical Issue' | 'Billing' | 'Other'
```

#### RoutingEngine

```typescript
interface RoutingEngine {
  assignTicket(ticket: Ticket, triageResult: TriageResult): Assignment
}

interface Assignment {
  supportMemberId: string
  assignedAt: Date
  reason: string
}

interface SupportTeamMember {
  id: string
  name: string
  email: string
  expertise: TicketCategory[]
  regions: string[]
  currentWorkload: number
  maxWorkload: number
}
```

#### DashboardService

```typescript
interface DashboardService {
  getRealTimeMetrics(): Promise<RealTimeMetrics>
  getTicketVolumeTrend(params: TrendParams): Promise<TrendData>
  getQuestionTopics(params: TopicParams): Promise<TopicFrequency[]>
  getBugFrequency(params: BugParams): Promise<BugReport[]>
  exportTrendData(params: ExportParams): Promise<CSVFile>
}

interface RealTimeMetrics {
  activeTickets: number
  staleTickets: number
  pendingReply: number
  slaComplianceToday: number
  slaComplianceWeek: number
  slaComplianceMonth: number
  avgResponseTime: number
  avgResolutionTime: number
  ticketsByPriority: Record<string, number>
  ticketsByCategory: Record<string, number>
  ticketsByRegion: Record<string, number>
}
```

#### NotificationService

```typescript
interface NotificationService {
  sendNotification(notification: Notification): Promise<void>
}

interface Notification {
  recipientId: string
  type: 'ticket_assigned' | 'ticket_stale' | 'customer_reply' | 'priority_escalated'
  ticketId: string
  channels: ('email' | 'in_app')[]
  priority: 'normal' | 'urgent'
}
```

## Data Models

### Ticket

```typescript
interface Ticket {
  id: string
  createdAt: Date
  updatedAt: Date
  
  // Customer Information
  customerEmail: string
  customerName?: string
  
  // Content
  subject: string
  description: string
  communicationSource: 'email' | 'call'
  
  // Triage Results
  sentimentScore: number
  sentimentCategory: 'Positive' | 'Neutral' | 'Negative'
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical'
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  category: TicketCategory
  region: string
  
  // Assignment
  assignedTo?: string
  assignedAt?: Date
  
  // Status Tracking
  status: 'active' | 'pending_reply' | 'stale' | 'closed'
  isStale: boolean
  lastResponseAt?: Date
  lastCustomerReplyAt?: Date
  closedAt?: Date
  
  // SLA Tracking
  slaDeadline: Date
  slaMet?: boolean
  responseTime?: number // milliseconds
  resolutionTime?: number // milliseconds
  
  // Metadata
  tags: string[]
  relatedTickets: string[]
}
```

### TicketEvent

```typescript
interface TicketEvent {
  id: string
  ticketId: string
  timestamp: Date
  eventType: 'created' | 'assigned' | 'responded' | 'customer_replied' | 'escalated' | 'closed' | 'marked_stale'
  actorId?: string
  actorType: 'system' | 'support_member' | 'customer'
  metadata: Record<string, any>
}
```

### TrendDataPoint

```typescript
interface TrendDataPoint {
  timestamp: Date
  metric: string
  value: number
  dimensions: Record<string, string> // e.g., { category: 'Bug', region: 'US' }
}
```

### FeatureLaunch

```typescript
interface FeatureLaunch {
  id: string
  name: string
  launchDate: Date
  description: string
  affectedFeatures: string[]
}
```

### QuestionTopic

```typescript
interface QuestionTopic {
  topic: string
  keywords: string[]
  frequency: number
  category: TicketCategory
  firstSeen: Date
  lastSeen: Date
  isTrending: boolean
}
```

### BugReport

```typescript
interface BugReport {
  bugDescription: string
  affectedFeature: string
  frequency: number
  ticketIds: string[]
  firstReported: Date
  lastReported: Date
  isCritical: boolean
  avgSentiment: number
}
```

### Database Schema

**tickets table**
- Primary key: id
- Indexes: status, priority, category, region, assignedTo, createdAt, slaDeadline
- Full-text search: subject, description

**ticket_events table**
- Primary key: id
- Foreign key: ticketId → tickets.id
- Index: ticketId, timestamp, eventType

**trend_data table**
- Composite primary key: (timestamp, metric, dimensions)
- Indexes: timestamp, metric
- Partitioned by timestamp (monthly)

**feature_launches table**
- Primary key: id
- Index: launchDate

**question_topics table**
- Primary key: topic
- Indexes: frequency, category, lastSeen

**bug_reports table**
- Primary key: bugDescription + affectedFeature (composite)
- Indexes: frequency, isCritical, lastReported

**support_team_members table**
- Primary key: id
- Indexes: expertise (array), regions (array)


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Communication Data Extraction Completeness

*For any* valid Support_Communication with customer contact information, subject, and description, the ticket creation process SHALL extract and populate all three data elements correctly in the resulting Ticket.

**Validates: Requirements 1.3, 1.4**

### Property 2: Unique Ticket Identifier Generation

*For any* set of tickets created by the system, all ticket identifiers SHALL be unique.

**Validates: Requirements 1.5**

### Property 3: Ticket Creation Timestamp Invariant

*For any* ticket created by the system, the createdAt timestamp SHALL be populated and SHALL be within a reasonable time window of the actual creation time.

**Validates: Requirements 1.6**

### Property 4: Sentiment Score Range Validity

*For any* Support_Communication content analyzed by the Sentiment Analyzer, the resulting Sentiment_Score SHALL be within the valid range [-1.0, 1.0].

**Validates: Requirements 2.1**

### Property 5: Sentiment Classification Completeness

*For any* Sentiment_Score value, the classification SHALL map to exactly one of the three valid categories: Positive, Neutral, or Negative, and the mapping SHALL be consistent for the same score.

**Validates: Requirements 2.2**

### Property 6: Negative Sentiment Flagging

*For any* ticket with Sentiment_Category classified as Negative, the ticket SHALL be flagged for high-priority review.

**Validates: Requirements 2.3**

### Property 7: Urgency Level Classification Validity

*For any* urgency determination by the Urgency Detector, the resulting Urgency_Level SHALL be one of the four valid levels: Low, Medium, High, or Critical.

**Validates: Requirements 3.1, 3.2**

### Property 8: Urgency-to-Priority Mapping Consistency

*For any* ticket with Urgency_Level of Critical, the assigned Priority SHALL be P1, and for any ticket with Urgency_Level of High, the assigned Priority SHALL be P2.

**Validates: Requirements 3.3, 3.4**

### Property 9: Triage Data Persistence Round-Trip

*For any* ticket with assigned Sentiment_Score and Urgency_Level, storing and retrieving the ticket SHALL preserve both values exactly.

**Validates: Requirements 2.4, 3.5**

### Property 10: Priority Calculation from Sentiment and Urgency

*For any* combination of Sentiment_Score and Urgency_Level, the Triage Engine SHALL calculate Priority consistently according to the business rules, and the same inputs SHALL always produce the same Priority.

**Validates: Requirements 4.4**

### Property 11: Category Assignment Consistency

*For any* Support_Communication content with specific keywords, the Category assignment SHALL be consistent—the same content SHALL always produce the same Category.

**Validates: Requirements 4.5**

### Property 12: Region Assignment Consistency

*For any* customer data with location or organizational identifiers, the Region assignment SHALL be consistent—the same customer data SHALL always produce the same Region.

**Validates: Requirements 4.6**

### Property 13: Routing Expertise Matching

*For any* ticket assigned by the Routing Engine, the assigned Support_Team_Member SHALL have expertise matching the ticket's Category.

**Validates: Requirements 5.2**

### Property 14: Routing Region Matching

*For any* ticket assigned by the Routing Engine, the assigned Support_Team_Member SHALL have regional responsibility covering the ticket's Region.

**Validates: Requirements 5.3**

### Property 15: Routing Load Balancing

*For any* set of tickets routed to a team of Support_Team_Members, the distribution of assignments SHALL respect workload limits—no team member SHALL be assigned more tickets than their maxWorkload allows.

**Validates: Requirements 5.4**

### Property 16: Assignment Timestamp Invariant

*For any* ticket assigned to a Support_Team_Member, the assignedAt timestamp SHALL be populated and SHALL be greater than or equal to the ticket's createdAt timestamp.

**Validates: Requirements 5.6**

### Property 17: SLA Deadline Calculation Correctness

*For any* ticket with a given Priority, the calculated SLA deadline SHALL follow the business rules for that Priority level consistently.

**Validates: Requirements 6.1**

### Property 18: Elapsed Time Calculation Correctness

*For any* ticket with createdAt and closedAt timestamps, the calculated elapsed time SHALL equal the difference between closedAt and createdAt.

**Validates: Requirements 6.2**

### Property 19: SLA Compliance Determination

*For any* ticket with an SLA deadline and closure time, the system SHALL correctly determine whether the SLA was met (closedAt <= slaDeadline) or exceeded (closedAt > slaDeadline).

**Validates: Requirements 6.3**

### Property 20: SLA Compliance Percentage Calculation

*For any* set of closed tickets with SLA status, the calculated percentage of tickets meeting SLA SHALL equal (count of tickets with slaMet=true) / (total count of closed tickets) * 100, regardless of the time window (day, week, month).

**Validates: Requirements 6.4, 6.5, 6.6**

### Property 21: Ticket Status Counting Accuracy

*For any* set of tickets with various statuses, the count of tickets matching a specific status filter SHALL equal the actual number of tickets with that status in the set.

**Validates: Requirements 7.1, 7.4, 8.2, 9.2**

### Property 22: Staleness Detection Correctness

*For any* ticket and current timestamp, the ticket SHALL be classified as stale if and only if: (no response within 24 hours of creation) OR (no response within 48 hours of last customer reply).

**Validates: Requirements 7.2, 7.3**

### Property 23: Stale Ticket List Filtering

*For any* set of tickets, the list of stale tickets SHALL contain only tickets that meet the staleness criteria, and SHALL include all tickets that meet the criteria.

**Validates: Requirements 7.5**

### Property 24: Ticket Status Transition Correctness

*For any* ticket receiving a support member response, the status SHALL transition to pending_reply, and for any pending_reply ticket receiving a customer reply, the status SHALL transition to active.

**Validates: Requirements 8.1, 8.4**

### Property 25: Pending Reply List with Elapsed Time

*For any* set of tickets with pending_reply status, the list SHALL contain only pending_reply tickets, and the elapsed time since last response SHALL be calculated correctly for each ticket.

**Validates: Requirements 8.3**

### Property 26: Follow-Up Flagging Logic

*For any* ticket with pending_reply status and current timestamp, the ticket SHALL be flagged for follow-up review if and only if more than 72 hours have elapsed since the last response.

**Validates: Requirements 8.5**

### Property 27: Average Time Calculation Correctness

*For any* set of tickets with response times or resolution times, the calculated average SHALL equal the sum of times divided by the count of tickets.

**Validates: Requirements 9.3, 9.4**

### Property 28: Ticket Distribution by Dimension

*For any* set of tickets and any dimension (Priority, Category, or Region), the distribution counts SHALL sum to the total ticket count, and each ticket SHALL be counted exactly once in its corresponding dimension value.

**Validates: Requirements 9.5, 9.6, 9.7**

### Property 29: Time-Series Volume Aggregation

*For any* set of tickets and time granularity (daily or weekly), the aggregated volume for each time bucket SHALL equal the count of tickets with createdAt timestamps falling within that bucket.

**Validates: Requirements 10.1, 10.2**

### Property 30: Ticket Spike Detection

*For any* time series of daily ticket volumes, a spike SHALL be identified if and only if the volume for a given day exceeds the previous 7-day average by more than 50%.

**Validates: Requirements 10.3**

### Property 31: Filtered Volume Calculation

*For any* set of tickets and filter criteria (Category or Region), the filtered volume SHALL equal the count of tickets matching the filter criteria.

**Validates: Requirements 10.5, 10.6, 12.5**

### Property 32: Post-Launch Volume Change Calculation

*For any* Feature_Launch date and ticket set, the 7-day volume change SHALL equal the difference between the ticket count in the 7 days after launch and the ticket count in the 7 days before launch.

**Validates: Requirements 11.2**

### Property 33: Percentage Change Calculation

*For any* two volume values (before and after), the percentage change SHALL equal ((after - before) / before) * 100.

**Validates: Requirements 11.3**

### Property 34: Top-N Ranking Correctness

*For any* set of items with frequency counts and ranking parameter N, the top N items SHALL be the N items with the highest frequency counts, ordered by frequency descending.

**Validates: Requirements 11.4, 12.2, 12.3, 13.2**

### Property 35: Topic Extraction Consistency

*For any* ticket content with specific keywords or phrases, the extracted question topics SHALL be consistent—the same content SHALL always produce the same set of topics.

**Validates: Requirements 12.1**

### Property 36: Frequency Counting Accuracy

*For any* set of items (topics or bugs) appearing in tickets, the frequency count for each item SHALL equal the actual number of tickets containing that item.

**Validates: Requirements 12.4, 13.3**

### Property 37: Trending Topic Detection

*For any* question topic and 7-day time window, the topic SHALL be flagged as trending if and only if it appears in more than 20 tickets within that window.

**Validates: Requirements 12.6**

### Property 38: Bug Information Extraction

*For any* ticket categorized as Bug, the system SHALL extract both the bug description and the affected feature from the ticket content.

**Validates: Requirements 13.1**

### Property 39: Critical Bug Detection

*For any* bug and 7-day time window, the bug SHALL be flagged as critical if and only if it is reported in more than 10 tickets within that window.

**Validates: Requirements 13.4**

### Property 40: Negative Sentiment Grouping

*For any* set of tickets, grouping by Category and filtering for Negative sentiment SHALL produce groups where every ticket has Sentiment_Category = Negative, and all negative sentiment tickets SHALL appear in exactly one group.

**Validates: Requirements 13.5**

### Property 41: Friction Score Calculation

*For any* product feature and associated ticket set, the friction score SHALL be calculated consistently based on ticket volume and average Sentiment_Score, and the same inputs SHALL always produce the same friction score.

**Validates: Requirements 13.6**

### Property 42: CSV Export Field Completeness

*For any* data set exported to CSV format, the resulting CSV SHALL contain all required fields including timestamps, categories, and metrics, and each row SHALL correspond to one data item.

**Validates: Requirements 14.5**


## Error Handling

### Error Categories

#### 1. Input Validation Errors

**Malformed Communication Data**
- **Scenario**: Email or call data missing required fields (customer email, content)
- **Handling**: Log error, send alert to support manager, create partial ticket with "needs_review" flag
- **Recovery**: Manual review queue for support manager to complete ticket data

**Invalid Customer Data**
- **Scenario**: Customer email format invalid, location data corrupted
- **Handling**: Use default values (region = "Unknown"), flag for review
- **Recovery**: Ticket still created but marked for data correction

#### 2. Processing Errors

**Sentiment Analysis Failure**
- **Scenario**: NLP service unavailable or content too short/corrupted
- **Handling**: Assign neutral sentiment (0.0), log warning
- **Recovery**: Retry analysis asynchronously, update ticket when successful

**Urgency Detection Failure**
- **Scenario**: Content analysis fails or returns ambiguous results
- **Handling**: Assign Medium urgency as default, log warning
- **Recovery**: Manual review if ticket remains unresolved for extended period

**Category Classification Failure**
- **Scenario**: No keywords match known categories
- **Handling**: Assign "Other" category, flag for manual categorization
- **Recovery**: Support manager reviews and recategorizes

**Region Assignment Failure**
- **Scenario**: No location data or organizational identifier available
- **Handling**: Assign "Global" or "Unknown" region, route to general support team
- **Recovery**: Update region when customer provides location in conversation

#### 3. Routing Errors

**No Available Team Member**
- **Scenario**: All team members at max workload or no one has required expertise
- **Handling**: Add ticket to overflow queue, send alert to support manager
- **Recovery**: Assign to manager or wait for team member availability

**Team Member Unavailable**
- **Scenario**: Assigned team member is offline, on leave, or account disabled
- **Handling**: Reassign to next best match based on routing criteria
- **Recovery**: Update assignment, notify new assignee

#### 4. Data Persistence Errors

**Database Write Failure**
- **Scenario**: Database connection lost, transaction timeout, constraint violation
- **Handling**: Retry with exponential backoff (3 attempts), queue for later persistence
- **Recovery**: Store in message queue, process when database available

**Cache Update Failure**
- **Scenario**: Redis connection lost, cache full
- **Handling**: Log error, continue operation (cache is not critical path)
- **Recovery**: Cache will rebuild on next read, eventual consistency

#### 5. External Service Errors

**Email Service Failure**
- **Scenario**: Email provider API down, rate limit exceeded
- **Handling**: Queue notifications for retry, log failure
- **Recovery**: Retry with exponential backoff, escalate to in-app notification if email fails

**Notification Delivery Failure**
- **Scenario**: Notification service unavailable, recipient email bounces
- **Handling**: Log failure, mark notification as failed in database
- **Recovery**: Retry up to 3 times, then mark as permanently failed and alert support manager

#### 6. Performance Degradation

**SLA Violation Risk**
- **Scenario**: Processing taking longer than expected (approaching 30-second limit)
- **Handling**: Log performance warning, continue processing
- **Recovery**: Alert engineering team if pattern persists, scale resources

**High Load Conditions**
- **Scenario**: Ticket spike causing system slowdown
- **Handling**: Enable rate limiting, prioritize P1/P2 tickets
- **Recovery**: Auto-scale processing resources, queue lower-priority tickets

### Error Response Patterns

#### Graceful Degradation
- System continues operating with reduced functionality rather than failing completely
- Example: If sentiment analysis fails, ticket still created with default values

#### Retry with Backoff
- Transient failures (network, service unavailable) retried with exponential backoff
- Max 3 retries with delays: 1s, 2s, 4s

#### Circuit Breaker
- If external service fails repeatedly, circuit opens to prevent cascading failures
- After cooldown period, circuit half-opens to test recovery

#### Dead Letter Queue
- Failed operations moved to DLQ for manual investigation
- Alerts sent to engineering team for DLQ items

### Logging and Monitoring

**Error Logging**
- All errors logged with context: ticket ID, timestamp, error type, stack trace
- Structured logging for easy querying and alerting

**Metrics and Alerts**
- Error rate by type (threshold: >5% of operations)
- Processing latency (threshold: >20 seconds for ticket creation)
- SLA compliance rate (threshold: <95%)
- Queue depth (threshold: >100 items)
- External service availability (threshold: <99%)

**Health Checks**
- Liveness: Service is running and accepting requests
- Readiness: Service can process requests (dependencies available)
- Dependency checks: Database, cache, external services

## Testing Strategy

### Overview

The Intelligent Support Center requires a comprehensive testing approach that combines property-based testing for core business logic, example-based unit tests for specific scenarios, and integration tests for external dependencies and infrastructure.

### Property-Based Testing

**Scope**: Core business logic functions that operate on data transformations, calculations, and rule-based decisions.

**Library**: fast-check (JavaScript/TypeScript) or Hypothesis (Python) or QuickCheck (Haskell)

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: intelligent-support-center, Property {number}: {property_text}`

**Property Test Coverage**:

1. **Data Extraction and Validation** (Properties 1-3)
   - Test communication parsing with randomly generated emails/calls
   - Verify unique ID generation across large sets
   - Validate timestamp invariants

2. **Sentiment and Urgency Analysis** (Properties 4-9)
   - Test sentiment score range and classification with random content
   - Test urgency-to-priority mapping with all combinations
   - Verify round-trip persistence of triage data

3. **Triage Logic** (Properties 10-12)
   - Test priority calculation with random sentiment/urgency combinations
   - Test category and region assignment consistency

4. **Routing Logic** (Properties 13-16)
   - Test expertise and region matching with random team configurations
   - Test load balancing with various workload distributions
   - Verify assignment timestamp invariants

5. **SLA Tracking** (Properties 17-20)
   - Test SLA deadline calculation with random priorities
   - Test elapsed time and compliance determination with random timestamps
   - Test percentage calculations with random ticket sets

6. **Status and Counting** (Properties 21-26)
   - Test ticket counting with random status distributions
   - Test staleness detection with random timestamps
   - Test status transitions with random event sequences

7. **Metrics and Aggregations** (Properties 27-33)
   - Test average calculations with random time values
   - Test distribution counting with random ticket sets
   - Test time-series aggregation with random date ranges
   - Test spike detection with random volume patterns
   - Test filtering with random criteria

8. **Trend Analysis** (Properties 34-41)
   - Test top-N ranking with random frequency distributions
   - Test topic extraction consistency with random content
   - Test frequency counting with random item sets
   - Test trending and critical detection with random time windows
   - Test friction score calculation with random inputs

9. **Data Export** (Property 42)
   - Test CSV generation with random data sets
   - Verify field completeness and format

**Generator Strategies**:
- **Tickets**: Generate with random IDs, timestamps, statuses, priorities, categories, regions
- **Communications**: Generate with random content, customer data, subjects
- **Team Members**: Generate with random expertise, regions, workload levels
- **Time Series**: Generate with random volumes, dates, patterns
- **Edge Cases**: Include empty strings, whitespace, special characters, boundary values, null/undefined

### Unit Testing

**Scope**: Specific examples, edge cases, and error conditions not fully covered by property tests.

**Examples**:
- Specific sentiment analysis examples (e.g., "urgent help needed" → High urgency)
- Specific category keywords (e.g., "billing issue" → Billing category)
- Boundary conditions (e.g., exactly 24 hours for staleness)
- Error handling paths (e.g., missing customer email)
- State machine transitions (e.g., active → pending_reply → active)

**Test Organization**:
- Group by component (TriageEngine, RoutingEngine, DashboardService, etc.)
- Use descriptive test names: `should assign P1 priority when urgency is Critical`
- Mock external dependencies (database, cache, notification service)

### Integration Testing

**Scope**: External dependencies, infrastructure, timing constraints, and end-to-end workflows.

**Test Categories**:

1. **Communication Ingestion** (Requirements 1.1, 1.2)
   - Mock email/call receivers
   - Verify ticket creation within 30 seconds
   - Test with various communication formats

2. **Performance and Timing** (Requirements 4.1-4.3, 5.1, 5.5, 6.4, 14.4, 15.5, 15.6)
   - Verify triage completes within 10 seconds
   - Verify routing completes within 15 seconds
   - Verify notifications delivered within SLA
   - Verify CSV export completes within 10 seconds

3. **Database Operations**
   - Test ticket CRUD operations
   - Test transaction handling and rollback
   - Test query performance with large datasets
   - Test concurrent access and locking

4. **Cache Operations**
   - Test cache invalidation on ticket updates
   - Test cache miss handling
   - Test cache consistency with database

5. **Notification Service** (Requirements 5.5, 7.6, 15.1-15.6)
   - Mock email and in-app notification services
   - Verify notifications sent for all trigger events
   - Test retry logic for failed deliveries

6. **Dashboard Refresh** (Requirement 9.1)
   - Test WebSocket connections for real-time updates
   - Verify 60-second refresh cycle

7. **UI Rendering** (Requirements 10.4, 11.1)
   - Test spike highlighting on graphs
   - Test feature launch markers on graphs

**Test Environment**:
- Use Docker containers for database and cache
- Use test doubles for external services (email, call transcription)
- Use in-memory implementations where possible for speed

### Smoke Testing

**Scope**: One-time configuration and setup verification.

**Tests**:
- Export functions are available (Requirements 14.1-14.3)
- Database schema is correct
- Required indexes exist
- Environment variables are set
- External service credentials are valid

### End-to-End Testing

**Scope**: Complete user workflows from communication to resolution.

**Scenarios**:
1. **Happy Path**: Email received → Ticket created → Triaged → Routed → Resolved → Closed
2. **Escalation Path**: Low priority ticket → Customer frustrated → Sentiment negative → Priority escalated
3. **Stale Ticket Path**: Ticket created → No response → Becomes stale → Notification sent → Resolved
4. **Spike Detection Path**: Normal volume → Feature launch → Spike detected → Dashboard highlights

**Test Data**:
- Use realistic customer communications
- Use representative team configurations
- Use time-accelerated scenarios for staleness testing

### Test Execution Strategy

**Local Development**:
- Run unit tests and property tests on every commit
- Fast feedback loop (<30 seconds for unit/property tests)

**CI/CD Pipeline**:
- Run all unit and property tests on every pull request
- Run integration tests on merge to main branch
- Run smoke tests on deployment to staging
- Run end-to-end tests nightly on staging

**Performance Testing**:
- Load testing with realistic ticket volumes (1000+ tickets/hour)
- Stress testing to identify breaking points
- Latency testing to verify SLA compliance under load

### Coverage Goals

- **Line Coverage**: >80% for business logic code
- **Branch Coverage**: >75% for conditional logic
- **Property Coverage**: 100% of correctness properties implemented as tests
- **Integration Coverage**: All external dependencies and timing constraints tested

### Test Maintenance

- Review and update property tests when business rules change
- Add new properties when new requirements are added
- Refactor tests to match code structure changes
- Remove obsolete tests when features are deprecated

