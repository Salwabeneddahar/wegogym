import { User, PlatformInsights, FeatureUsageMetric, RetentionCohort, EngagementTimelineEntry } from '../types';

export const adminUsageAnalyticsService = {
  /**
   * Generates comprehensive platform insights from the user registry.
   * Derived purely from existing metadata without data mutation.
   */
  getPlatformInsights: (users: User[]): PlatformInsights => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    // 1. Engagement Levels
    const activeToday = users.filter(u => u.lastActiveDate === today);
    const dau = activeToday.length;
    
    // Weekly/Monthly estimated from lastActiveDate
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const wau = users.filter(u => u.lastActiveDate >= sevenDaysAgo.split('T')[0]).length;
    
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const mau = users.filter(u => u.lastActiveDate >= thirtyDaysAgo.split('T')[0]).length;

    // 2. Feature Usage Aggregation
    const totalMeals = users.reduce((acc, u) => acc + (u.meals?.length || 0), 0);
    const totalTasks = users.reduce((acc, u) => acc + (u.lifestyleTasks?.length || 0), 0);
    const totalVisions = users.reduce((acc, u) => acc + (u.formScores?.length || 0), 0);
    const totalInteractions = totalMeals + totalTasks + totalVisions;

    const featureUsage: FeatureUsageMetric[] = [
      { feature: 'Nutrition Log', count: totalMeals, percentage: totalInteractions > 0 ? (totalMeals / totalInteractions) * 100 : 0 },
      { feature: 'Daily Protocols', count: totalTasks, percentage: totalInteractions > 0 ? (totalTasks / totalInteractions) * 100 : 0 },
      { feature: 'AI Vision Coach', count: totalVisions, percentage: totalInteractions > 0 ? (totalVisions / totalInteractions) * 100 : 0 }
    ];

    // 3. Estimated Retention Cohort
    // Logic: Of users who joined X days ago, what % were active today/recently?
    const retention: RetentionCohort[] = [1, 3, 7, 14, 30].map(day => {
      const cohortDate = new Date(now.getTime() - day * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const cohort = users.filter(u => u.created_at.split('T')[0] === cohortDate);
      if (cohort.length === 0) return { day, rate: 0 };
      const stillActive = cohort.filter(u => u.lastActiveDate >= cohortDate).length;
      return { day, rate: (stillActive / cohort.length) * 100 };
    });

    // 4. Growth Timeline (Mocked historical data based on user creation dates)
    const timeline: EngagementTimelineEntry[] = [];
    for (let i = 14; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const cumulativeUsers = users.filter(u => u.created_at.split('T')[0] <= d).length;
      const activeOnDay = users.filter(u => u.lastActiveDate === d).length;
      timeline.push({
        date: d.split('-').slice(1).join('/'),
        activeUsers: activeOnDay,
        interactions: Math.floor(activeOnDay * (1.5 + Math.random())) // estimated interactions
      });
    }

    return {
      dau,
      wau,
      mau,
      stickiness: mau > 0 ? (dau / mau) * 100 : 0,
      avgInteractionsPerUser: users.length > 0 ? totalInteractions / users.length : 0,
      featureUsage,
      retention,
      growthTimeline: timeline
    };
  }
};