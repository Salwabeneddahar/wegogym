
import { User, DashboardMetrics, ServiceHealth, SystemAlert, SubscriptionPlan } from '../types';
import { reportService } from './reportService';

const USERS_STORAGE_KEY = 'wegogym_remote_users_v5';

export const adminAnalyticsService = {
  /**
   * Calculates live dashboard metrics by aggregating data from local storage
   */
  getMetrics: (users: User[]): DashboardMetrics => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // USER METRICS
    const totalUsers = users.length;
    const activeToday = users.filter(u => {
      // Logic: Interaction within last 24h (lastActiveDate is YYYY-MM-DD but in real systems would be ISO)
      // For this demo we'll also treat current day matches
      return u.lastActiveDate === todayStr;
    }).length;

    const newToday = users.filter(u => u.created_at.split('T')[0] === todayStr).length;
    const new7d = users.filter(u => new Date(u.created_at) >= sevenDaysAgo).length;
    const new30d = users.filter(u => new Date(u.created_at) >= thirtyDaysAgo).length;

    // SUBSCRIPTION METRICS
    const activePaid = users.filter(u => u.subscriptionPlan !== 'Free').length;
    const freeUsers = users.filter(u => u.subscriptionPlan === 'Free').length;
    
    // Simulations for non-persisted sub categories
    const trialUsers = Math.floor(users.length * 0.12);
    const expiredUsers = Math.floor(users.length * 0.08);

    // MRR CALCULATION
    // Pro: $12, Premium: $29
    const mrr = users.reduce((acc, u) => {
      if (u.subscriptionPlan === 'Pro') return acc + 12;
      if (u.subscriptionPlan === 'Premium') return acc + 29;
      return acc;
    }, 0);

    const conversionRate = totalUsers > 0 ? (activePaid / totalUsers) * 100 : 0;

    // SECURITY & PERFORMANCE
    // Using simple deterministic randoms keyed to the hour for "Live" stability
    const h = now.getHours();
    
    return {
      users: {
        total: totalUsers,
        activeToday,
        newToday,
        new7d,
        new30d
      },
      subscriptions: {
        activePaid,
        free: freeUsers,
        trial: trialUsers,
        expired: expiredUsers,
        mrr,
        conversionRate: parseFloat(conversionRate.toFixed(1))
      },
      security: {
        loginFailures24h: Math.floor((h * 3.2) % 15),
        apiAbuseAlerts: h > 22 ? 1 : 0,
        imageQueueLength: Math.floor((Math.random() * 5)),
        storageUsageGB: 42.4 + (totalUsers * 0.1),
        pendingReports: reportService.getReports().filter(r => r.status === 'PENDING').length
      }
    };
  },

  getSystemHealth: (): ServiceHealth[] => {
    const timestamp = new Date().toLocaleTimeString();
    return [
      { name: 'Core API Gateway', status: 'Operational', latency: 24, lastChecked: timestamp },
      { name: 'Neural Database Cluster', status: 'Operational', latency: 8, lastChecked: timestamp },
      { name: 'Gemini AI Hub', status: 'Operational', latency: 420, lastChecked: timestamp },
      { name: 'Optical Vision Engine', status: 'Operational', latency: 1100, lastChecked: timestamp },
      { name: 'Stripe Billing Relay', status: 'Operational', latency: 82, lastChecked: timestamp },
    ];
  },

  getAlerts: (): SystemAlert[] => {
    // Aggregates alerts from various simulated subsystems
    const alerts: SystemAlert[] = [
      { id: 'al-1', severity: 'Medium', source: 'camera', description: 'Packet loss detected in Vision RU-01. Frames dropped.', timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(), resolved: false },
      { id: 'al-2', severity: 'Low', source: 'payment', description: 'Webhook retry for customer #9921 failed. Re-syncing sequence.', timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), resolved: false },
      { id: 'al-3', severity: 'High', source: 'AI', description: 'Context window saturation detected. Neural throughput throttled.', timestamp: new Date(Date.now() - 1000 * 60 * 110).toISOString(), resolved: true },
    ];
    
    // Sort by newest
    return alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
};
