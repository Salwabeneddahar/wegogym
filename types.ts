export enum AppView {
  LANDING = 'LANDING',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  WORKOUT = 'WORKOUT',
  PLANNER = 'PLANNER',
  NUTRITION = 'NUTRITION',
  ANALYTICS = 'ANALYTICS',
  LIBRARY = 'LIBRARY',
  AUTH = 'AUTH',
  PROFILE = 'PROFILE',
  SETTINGS = 'SETTINGS',
  VOICE_ASSISTANT = 'VOICE_ASSISTANT',
  LIFESTYLE_TODO = 'LIFESTYLE_TODO',
  CONTACT = 'CONTACT',
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  SUBSCRIBE = 'SUBSCRIBE',
  COMMUNITY = 'COMMUNITY',
  NOTIFICATIONS_CENTER = 'NOTIFICATIONS_CENTER',
  ADMIN_COMMUNITY = 'ADMIN_COMMUNITY'
}

export type UserRole = 'owner' | 'super_admin' | 'admin' | 'moderator' | 'viewer' | 'user';
export type AccountStatus = 'Active' | 'Suspended' | 'Banned';
export type Goal = 'Bulking' | 'Cutting' | 'Maintenance' | 'Endurance';
export type Language = 'en' | 'ru' | 'zh';
export type TaskCategory = 'health' | 'food' | 'fitness' | 'routine' | 'personal';
export type Priority = 'low' | 'medium' | 'high';
export type Theme = 'light' | 'dark';
export type MediaType = 'IMAGE' | 'GIF' | 'VIDEO';
export type SubscriptionPlan = 'Free' | 'Pro' | 'Premium';
export type AccountRate = 'Beginner' | 'Consistent' | 'Elite' | 'Neural Master';
export type CoachingLevel = 'Beginner' | 'Intermediate' | 'Advanced';

// --- MULTIPLE MEDIA ASSETS ---
export interface MediaAsset {
  id: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  title?: string;
  order: number;
  createdAt: string;
}

// --- COMMENT REACTIONS ---
export interface ReactionSummary {
  key: string;
  emoji: string;
  count: number;
}

export interface CommentReactionRecord {
  commentId: string;
  userId: string;
  reactionKey: string;
  createdAt: string;
}

// --- APPROVAL SYSTEM TYPES ---
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ApprovalActionType = 'REFUND_EXECUTION' | 'USER_PURGE' | 'ROLE_MUTATION' | 'SYSTEM_CALIBRATION';

export interface ApprovalRequest {
  id: string;
  requesterId: string;
  requesterEmail: string;
  actionType: ApprovalActionType;
  targetId: string;
  payload: any;
  status: ApprovalStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewerId?: string;
  rejectionReason?: string;
}

// --- FINANCIAL LEDGER TYPES ---
export type LedgerEventType = 'ACTIVATE' | 'UPGRADE' | 'DOWNGRADE' | 'CANCEL' | 'TRIAL' | 'REDEEM' | 'REFUND';
export type PaymentMethodType = 'card' | 'voucher' | 'trial' | 'none';

export interface FinancialLedgerEntry {
  ledger_id: string;
  user_id: string;
  username: string;
  event_type: LedgerEventType;
  plan_before: SubscriptionPlan;
  plan_after: SubscriptionPlan;
  amount: number;
  currency: string;
  payment_method: PaymentMethodType;
  card_type?: string;
  last4?: string;
  status: 'success' | 'failed' | 'COMPLETED';
  billing_cycle: 'monthly';
  next_billing_date?: string;
  source: string;
  timestamp: string;
  reason?: string;
  feedback?: string;
}

// --- ENTERPRISE RBAC TYPES ---
export type PermissionCategory = 'User Management' | 'Content' | 'Financial' | 'System' | 'Security';

export interface Permission {
  id: string;
  key: string;
  description: string;
  category: PermissionCategory;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean;
  createdAt: string;
  permissions: string[]; // Array of Permission Keys
}

export interface RoleAssignment {
  adminId: string;
  roleId: string;
  assignedAt: string;
  assignedBy: string;
}

// --- LOGGING EXTENSIONS ---
export type LogSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'WARNING' | 'INFO' | 'SECURITY';

export interface AdminSession {
  adminId: string;
  email: string;
  role: UserRole;
  token: string;
  loginTime: string;
  ipAddress: string;
  lastActivity: string; 
  expiresAt: string;
  sessionIntegrityToken: string;
  isDemoAccount?: boolean;
}

export interface AdminLog {
  id: string;
  adminId: string;
  adminEmail: string;
  adminRole: UserRole;
  action: string;
  targetId?: string;
  timestamp: string;
  ipAddress?: string;
  details?: string;
  severity: LogSeverity;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  action: string;
  ip?: string;
  device?: string;
  details?: string;
}

export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type SystemStatus = 'Operational' | 'Degraded' | 'Down';

export interface SystemAlert {
  id: string;
  severity: AlertSeverity;
  source: 'client' | 'server' | 'AI' | 'payment' | 'camera';
  description: string;
  timestamp: string;
  resolved: boolean;
}

export interface DashboardMetrics {
  users: {
    total: number;
    activeToday: number;
    newToday: number;
    new7d: number;
    new30d: number;
  };
  subscriptions: {
    activePaid: number;
    free: number;
    trial: number;
    expired: number;
    mrr: number;
    conversionRate: number;
  };
  security: {
    loginFailures24h: number;
    apiAbuseAlerts: number;
    imageQueueLength: number;
    storageUsageGB: number;
    pendingReports: number;
  };
}

export interface ServiceHealth {
  name: string;
  status: SystemStatus;
  latency?: number;
  lastChecked: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  weight: number;
  height: number;
  age: number;
  goal: Goal;
  role?: UserRole;
  status: AccountStatus;
  profilePictureUrl?: string | null;
  points: number;
  waterIntake: number;
  lastActiveDate: string;
  lifestyleTasks: LifestyleTask[];
  meals: MealLog[];
  formScores: number[];
  favorites: string[];
  created_at: string;
  theme: Theme;
  subscriptionPlan: SubscriptionPlan;
  language: Language;
  nutritionTargets: NutritionTargets;
  streakCount: number;
  hydrationLog: HydrationEntry[];
  hasCompletedTour?: boolean;
  activityHistory?: ActivityLogEntry[];
  alarmSoundId?: string;
  customAlarmData?: string;
  disabled?: boolean;
  preferredLanguage?: SupportedLanguage;
  refundStatus?: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  refundRequestedAt?: string;
  refundRejectionReason?: string;
}

export interface MealLog {
  id: string;
  timestamp: string;
  date: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore: number;
  pros: string[];
  cons: string[];
  improvementTip: string;
  imageUrl?: string;
}

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface HydrationEntry {
  time: string;
  amount: number;
}

export interface LifestyleTask {
  id: string;
  userId?: string;
  text: string;
  time: string;
  category: TaskCategory;
  priority: Priority;
  completed: boolean;
  reminderEnabled: boolean;
  notified: boolean;
  pointsAwarded: number;
  description?: string; // Added description property
}

export type SupportedLanguage = 'en-US' | 'zh-CN' | 'ru-RU';
export interface SystemSettings {
  appStatus: 'Active' | 'Maintenance';
  aiEnabled: boolean;
  aiTone: 'Supportive' | 'Strict' | 'Scientific';
  aiVerbosity: 'Concise' | 'Detailed';
  environment: 'DEV' | 'DEMO' | 'PROD';
}

export interface VisionFeedback {
  type: 'good' | 'adjust' | 'stop';
  message: string;
}

export type SettingGroup = 'System' | 'Features' | 'Notifications' | 'Localization' | 'Theme';

export interface SystemSetting {
  key: string;
  label: string;
  value: any;
  type: 'string' | 'boolean' | 'number' | 'json';
  group: SettingGroup;
  description: string;
  updatedAt: string;
  updatedBy?: string;
}

export type ReportTargetType = 'USER' | 'POST' | 'COMMENT';
export type ReportStatus = 'PENDING' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
export type ReportPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Report {
  id: string;
  reporterId: string;
  reporterUsername: string;
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerId?: string;
  reasonCode: string;
  reasonLabelSnapshot: string;
  reasonText?: string;
  status: ReportStatus;
  priority: ReportPriority;
  evidenceSnapshot: {
    username?: string;
    content?: string;
    title?: string;
    timestamp: string;
    metadata?: any;
    targetUserInfo?: any;
  };
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  assignedAdminId?: string;
  resolutionAction?: string;
}

export interface InstructionStep {
  id: string;
  order: number;
  text: string;
  key?: string; // fallback to translation key if present
  optional?: boolean;
  mediaUrl?: string | null;
}

export interface ExerciseDefinition {
  id: string;
  labelKey: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  equipmentKey: string;
  metValue: number;
  instructions: InstructionStep[];
  targetMuscles: string[];
  commonMistakes: string[];
  imageUrl: string;
  mediaType: MediaType;
  primaryMediaUrl?: string;
  posterUrl?: string;
  title?: string;
  likeCount?: number;
  mediaAssets?: MediaAsset[]; // PART 1: Multiple media
}

export interface LikeRecord {
  exerciseId: string;
  userId: string;
  createdAt: string;
}

export interface VaultExercise extends ExerciseDefinition {
  isPublic: boolean;
}

export interface VaultComment {
  id: string;
  exerciseId: string;
  userId: string;
  username: string;
  userAvatar?: string | null;
  content: string;
  isEdited: boolean;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  reportCount?: number;
  reactions?: ReactionSummary[]; // PART 4: Comment reactions
}

export interface ReportReason {
  code: string;
  label: string;
  description: string;
  severityWeight: number;
  isActive: boolean;
}

export interface FlagEvent {
  id: string;
  targetId: string;
  targetType: ReportTargetType;
  triggerReason: string;
  actionTaken: string;
  timestamp: string;
}

export interface ModerationSettings {
  autoFlagThreshold: number;
  autoHideEnabled: boolean;
  trustWeightingEnabled: boolean;
  escalationSlaHours: number;
}

export type NotificationChannel = 'in-app' | 'email' | 'push';
export type NotificationTarget = 'all' | 'premium' | 'specific';

export interface Notification {
  id: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  target: NotificationTarget;
  targetUserId?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'scheduled' | 'sent';
  scheduledAt?: string;
  createdAt: string;
  sentAt?: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  notificationId: string;
  title: string;
  message: string;
  isRead: boolean;
  receivedAt: string;
  channel: NotificationChannel;
}

export interface NotificationLog {
  id: string;
  notificationId: string;
  status: 'sent' | 'failed';
  sentAt: string;
  recipientsCount: number;
}

export type PostCategory = 'lifestyle' | 'fitness' | 'nutrition' | 'mental_health' | 'productivity' | 'daily_wins';

export interface CommunityPost {
  id: string;
  createdBy: string;
  username: string;
  content: string;
  category: PostCategory;
  isAnonymous: boolean;
  createdAt: string;
  accountRate: AccountRate;
  subscriptionType: SubscriptionPlan;
  isHidden: boolean;
  isPinned: boolean;
  isDeleted: boolean;
  commentsDisabled: boolean;
  reportCount?: number;
  likeCount?: number;
}

export interface PostReaction {
  postId: string;
  userId: string;
  reactionType: string;
}

export interface PostModerationMeta {
  isHidden: boolean;
  isPinned: boolean;
  isDeleted: boolean;
  commentsDisabled: boolean;
  moderatedAt?: string;
  contentOverride?: string;
}

export type BillingStatus = 'active' | 'trial' | 'expired' | 'cancelled';

export interface BillingHistoryEntry {
  date: string;
  action: string;
  oldPlan: SubscriptionPlan;
  newPlan: SubscriptionPlan;
  adminId?: string;
}

export interface BillingMetadata {
  userId: string;
  currentPlan: SubscriptionPlan;
  status: BillingStatus;
  trialEndsAt?: string;
  history: BillingHistoryEntry[];
}

export interface BillingInfo {
  cardBrand: string;
  last4: string;
  billingEmail: string;
  country: string;
  nextBillingDate?: string;
  price: number;
  currency: string;
  status: string;
  phoneNumber?: string;
  cardholderName?: string;
  expiryDate?: string;
}

export interface FeatureUsageMetric {
  feature: string;
  count: number;
  percentage: number;
}

export interface RetentionCohort {
  day: number;
  rate: number;
}

export interface EngagementTimelineEntry {
  date: string;
  activeUsers: number;
  interactions: number;
}

export interface PlatformInsights {
  dau: number;
  wau: number;
  mau: number;
  stickiness: number;
  avgInteractionsPerUser: number;
  featureUsage: FeatureUsageMetric[];
  retention: RetentionCohort[];
  growthTimeline: EngagementTimelineEntry[];
}

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface PaymentLog {
  id: string;
  paymentId: string;
  userId: string;
  action: string;
  timestamp: string;
  metadata?: any;
  isLedgerEntry?: boolean;
  ledgerData?: FinancialLedgerEntry;
}

export interface Invoice {
  id: string;
  paymentId: string;
  userId: string;
  amount: number;
  tax: number;
  total: number;
  issuedAt: string;
  status: 'paid' | 'refunded';
}

export interface Refund {
  id: string;
  paymentId: string;
  userId: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  resolvedAt?: string;
  // Enriched for the feature
  username?: string;
  plan?: SubscriptionPlan;
  amount?: number;
  feedback?: string;
  original_transaction_id?: string;
  refunded_at?: string;
  refund_status?: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  reason_code?: string;
  reason_label?: string;
  feedback_text?: string;
  refund_requested_at?: string;
  refund_decision_at?: string;
  refund_decision_by?: string;
  refund_rejection_reason?: string;
}

export interface RevenueSummary {
  totalRevenue: number;
  monthlyRevenue: number;
  totalRefunds: number;
  netIncome: number;
}

export type LifecycleStage = 'NEW' | 'ACTIVE' | 'AT_RISK' | 'INACTIVE';

export interface FunnelStep {
  label: string;
  count: number;
  conversion: number;
  dropoff: number;
}

export interface CohortRow {
  period: string;
  size: number;
  retention: number[];
}

export interface AnomalyAlert {
  id: string;
  type: 'DROP' | 'SPIKE';
  metric: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  timestamp: string;
  description: string;
}

export interface SaaSMetrics {
  lifecycle: Record<LifecycleStage, number>;
  funnels: {
    onboarding: FunnelStep[];
    monetization: FunnelStep[];
  };
  cohorts: CohortRow[];
  anomalies: AnomalyAlert[];
  churnRate: number;
  conversionToPaid: number;
}