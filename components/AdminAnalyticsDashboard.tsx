import React, { useState, useEffect, useMemo } from 'react';
import { User, PlatformInsights } from '../types';
import { adminUserService } from '../services/adminUserService';
import { adminUsageAnalyticsService } from '../services/adminUsageAnalyticsService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import AdminAdvancedAnalytics from './AdminAdvancedAnalytics';

const AdminAnalyticsDashboard: React.FC = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [subTab, setSubTab] = useState<'BASIC' | 'ADVANCED'>('BASIC');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const all = await adminUserService.getAllUsers();
        setUsers(all);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const insights = useMemo(() => adminUsageAnalyticsService.getPlatformInsights(users), [users]);
  const COLORS = ['#6366f1', '#4f46e5', '#818cf8', '#a5b4fc'];

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <i className="fas fa-circle-notch fa-spin text-4xl text-indigo-500"></i>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-24 page-transition">
      {/* Sub-Navigation Rail */}
      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5 w-fit">
        {['BASIC', 'ADVANCED'].map(tab => (
          <button
            key={tab}
            onClick={() => setSubTab(tab as any)}
            className={`px-8 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${subTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {tab === 'BASIC' ? 'Behavioral Overview' : 'Neural Insights (Pro)'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {subTab === 'BASIC' ? (
          <motion.div key="basic-analytics" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-10">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard 
                label={t('admin.analytics_v2.dau')} 
                value={insights.dau} 
                subValue={`${insights.stickiness.toFixed(1)}% Stickiness`}
                icon="fa-users" 
                color="indigo" 
              />
              <MetricCard 
                label={t('admin.analytics_v2.wau')} 
                value={insights.wau} 
                subValue="7D Active Horizon"
                icon="fa-calendar-week" 
                color="blue" 
              />
              <MetricCard 
                label={t('admin.analytics_v2.mau')} 
                value={insights.mau} 
                subValue="30D Performance"
                icon="fa-earth-americas" 
                color="slate" 
              />
              <MetricCard 
                label={t('admin.analytics_v2.intensity')} 
                value={insights.avgInteractionsPerUser.toFixed(1)} 
                subValue="Actions/User"
                icon="fa-bolt" 
                color="amber" 
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Engagement Trend */}
              <div className="lg:col-span-2 bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md">
                <div className="flex justify-between items-center mb-10">
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white">{t('admin.analytics_v2.growth_timeline')}</h3>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Platform-wide interaction flux</p>
                  </div>
                  <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/5">
                    {['daily', 'weekly'].map(mode => (
                      <button 
                        key={mode}
                        onClick={() => setViewMode(mode as any)}
                        className={`px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${viewMode === mode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={insights.growthTimeline}>
                      <defs>
                        <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff" opacity={0.05} />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10, fontWeight: 700}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                      <Tooltip 
                        contentStyle={{backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px'}}
                        itemStyle={{color: '#fff', fontSize: '11px', fontWeight: 800}}
                      />
                      <Area type="monotone" dataKey="activeUsers" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorEngagement)" />
                      <Area type="monotone" dataKey="interactions" stroke="#818cf8" strokeWidth={2} strokeDasharray="5 5" fill="transparent" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Feature Usage Distribution */}
              <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md">
                <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-10 border-b border-white/5 pb-6">
                  {t('admin.analytics_v2.feature_distribution')}
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={insights.featureUsage}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={8}
                        dataKey="count"
                      >
                        {insights.featureUsage.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-8 space-y-3">
                  {insights.featureUsage.map((f, i) => (
                    <div key={f.feature} className="flex justify-between items-center p-3 bg-white/[0.02] rounded-2xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[i]}}></div>
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{f.feature}</span>
                      </div>
                      <span className="text-xs font-mono text-white font-bold">{f.percentage.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Retention Matrix */}
            <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md">
              <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-10 flex items-center gap-3">
                <i className="fas fa-magnet text-indigo-500"></i> {t('admin.analytics_v2.retention_cohort')}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                {insights.retention.map(cohort => (
                  <div key={cohort.day} className="p-6 bg-white/[0.02] rounded-3xl border border-white/5 text-center group hover:border-indigo-500/30 transition-all">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Day {cohort.day} Retention</p>
                    <p className="text-4xl font-black text-white tracking-tighter group-hover:text-indigo-400 transition-colors">{cohort.rate.toFixed(0)}%</p>
                    <div className="mt-4 h-1 bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{width: 0}}
                        animate={{width: `${cohort.rate}%`}}
                        className="h-full bg-indigo-600"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <AdminAdvancedAnalytics />
        )}
      </AnimatePresence>
    </div>
  );
};

const MetricCard = ({ label, value, subValue, icon, color }: { label: string; value: string | number; subValue: string; icon: string; color: string }) => (
  <div className="bg-slate-950/40 p-8 rounded-[40px] border border-white/5 shadow-xl backdrop-blur-md group hover:border-indigo-500/30 transition-all">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
      color === 'indigo' ? 'bg-indigo-500/10 text-indigo-500' :
      color === 'blue' ? 'bg-blue-500/10 text-blue-500' :
      color === 'amber' ? 'bg-amber-500/10 text-amber-500' :
      'bg-slate-500/10 text-slate-500'
    }`}>
      <i className={`fas ${icon} text-lg`}></i>
    </div>
    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{label}</p>
    <p className="text-4xl font-black text-white tracking-tighter mb-2">{value}</p>
    <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">{subValue}</p>
  </div>
);

export default AdminAnalyticsDashboard;