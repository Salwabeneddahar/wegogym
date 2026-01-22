import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { User } from '../types';
import { useTranslation } from '../App';

interface AnalyticsProps {
  user: User;
}

const Analytics: React.FC<AnalyticsProps> = ({ user }) => {
  const { t } = useTranslation();
  // Export user activity as CSV
  const exportLogs = () => {
    try {
      const rows: string[] = [];
      rows.push(['type','id','date','label','value','details'].join(','));

      // Activity history (workout sessions)
      (activityHistory || []).forEach((s: any) => {
        rows.push(['session', s.id || '', s.startTime || '', s.exerciseId || '', s.durationMs || '', JSON.stringify(s)].join(','));
      });

      // Meals
      (meals || []).forEach((m: any) => {
        rows.push(['meal', m.id || '', m.date || m.timestamp || '', m.name || '', m.calories || 0, JSON.stringify(m)].join(','));
      });

      // Tasks
      (tasks || []).forEach((tk: any) => {
        rows.push(['task', tk.id || '', tk.time || '', tk.text || '', tk.completed ? 'completed' : 'pending', JSON.stringify(tk)].join(','));
      });

      const csv = rows.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `weoggym_logs_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed', e);
      alert(t('common.error'));
    }
  };
  
  // Safe defaults for user-owned collections
  const meals = user.meals || [];
  const tasks = user.lifestyleTasks || [];
  const activityHistory = user.activityHistory || [];

  // Aggregate meal data for trends
  const calorieTrend = useMemo(() => {
    const sourceMeals = (meals && meals.length > 0) ? meals : [
      { date: new Date().toISOString().split('T')[0], calories: 400 }
    ];
    const dailyMap = new Map<string, number>();
    sourceMeals.forEach(m => {
      const date = (m.date || new Date().toISOString()).split('-').slice(1).join('/');
      dailyMap.set(date, (dailyMap.get(date) || 0) + (m.calories || 0));
    });
    return Array.from(dailyMap.entries()).map(([name, kcal]) => ({ name, kcal })).sort((a,b) => a.name.localeCompare(b.name)).slice(-7);
  }, [meals]);

  // Points distribution by category
  const activityScore = useMemo(() => [
    { name: t('nav.nutrition'), val: (meals && meals.length > 0 ? meals.length : 1) * 10 },
    { name: t('nav.protocols'), val: (tasks && tasks.length > 0 ? tasks.filter(ts => ts.completed).length : 1) * 15 },
    { name: t('nav.analytics'), val: (activityHistory && activityHistory.length > 0 ? activityHistory.length : 0) * 5 },
    { name: t('workout.integrity'), val: (user.points || 0) - ((meals && meals.length > 0 ? meals.length : 1) * 10 + (tasks && tasks.length > 0 ? tasks.filter(ts => ts.completed).length : 1) * 15) },
  ], [meals, tasks, user.points, t]);

  const COLORS = ['#6366f1', '#4f46e5', '#818cf8'];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">{t('analytics.performanceMatrix')}</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">{t('analytics.performanceSubtitle')}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={exportLogs} className="px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-all shadow-sm">{t('analytics.exportLogs')}</button>
          <button className="px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-100/30">{t('analytics.calibrateEngine')}</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-panel p-10 rounded-[48px] border border-slate-200/40 dark:border-slate-800">
          <div className="flex justify-between items-start mb-12">
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-tight">{t('dashboard.metabolic')}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{t('analytics.caloricTrend')}</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-black text-indigo-600 tracking-tighter">
                {calorieTrend.reduce((acc, curr) => acc + curr.kcal, 0)}
              </span>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('analytics.weeklyTotalLabel')}</p>
            </div>
          </div>
          <div className="h-80 w-full">
            {calorieTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={calorieTrend}>
                  <defs>
                    <linearGradient id="colorKcal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.1} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 'bold'}} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)', background: '#0f172a'}}
                    itemStyle={{color: '#fff', fontSize: '12px', fontWeight: 'bold'}}
                    labelStyle={{display: 'none'}}
                  />
                  <Area type="monotone" dataKey="kcal" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorKcal)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600">
                <i className="fas fa-chart-line text-5xl mb-6 opacity-20"></i>
                <p className="font-black text-xs uppercase tracking-widest">{t('analytics.syncPending')}</p>
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel p-10 rounded-[48px] border border-slate-200/40 dark:border-slate-800">
          <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-tight mb-8">{t('analytics.nodeDistribution')}</h3>
          <div className="h-64 w-full">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityScore}>
                   <XAxis dataKey="name" hide />
                   <Tooltip 
                     cursor={{fill: 'transparent'}}
                     contentStyle={{borderRadius: '20px', border: 'none', background: '#1e293b'}}
                     itemStyle={{color: '#fff', fontSize: '10px'}}
                   />
                   <Bar dataKey="val" radius={[12, 12, 12, 12]}>
                      {activityScore.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                   </Bar>
                </BarChart>
             </ResponsiveContainer>
          </div>
          <div className="mt-10 space-y-4">
             {activityScore.map((s, i) => (
               <div key={s.name} className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }}></div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.name}</span>
                  </div>
                  <span className="font-black text-slate-900 dark:text-white">{s.val} {t('common.pts')}</span>
               </div>
             ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
          { label: t('analytics.longevity'), value: `${user.streakCount || 0} ${t('common.days')}`, icon: 'fa-bolt', color: 'text-indigo-600' },
          { label: t('analytics.purity'), value: '94.2%', icon: 'fa-heart-pulse', color: 'text-rose-500' },
          { label: t('analytics.efficiency'), value: t('analytics.optimized'), icon: 'fa-gauge-high', color: 'text-emerald-500' },
          { label: t('analytics.compliance'), value: `${Math.round((tasks.filter(ts=>ts.completed).length / (tasks.length || 1))*100)}%`, icon: 'fa-shield-halved', color: 'text-amber-500' },
        ].map((stat, i) => (
          <div key={i} className="glass-panel p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 hover:shadow-lg transition-all group">
            <div className={`w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-900 flex items-center justify-center ${stat.color} mb-6 transition-transform group-hover:scale-110`}>
              <i className={`fas ${stat.icon} text-lg`}></i>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Analytics;