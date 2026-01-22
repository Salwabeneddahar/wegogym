import React, { useState, useEffect, useMemo } from 'react';
import { User, SaaSMetrics } from '../types';
import { adminUserService } from '../services/adminUserService';
import { saasAnalyticsService } from '../services/saasAnalyticsService';
import { motion } from 'framer-motion';
import { useTranslation } from '../App';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie
} from 'recharts';

const AdminAdvancedAnalytics: React.FC = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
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

  const metrics = useMemo(() => saasAnalyticsService.calculateAdvancedMetrics(users), [users]);
  
  const lifecycleData = Object.entries(metrics.lifecycle).map(([name, value]) => ({ name, value }));
  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444'];

  if (isLoading) {
    return <div className="h-96 flex items-center justify-center"><i className="fas fa-atom fa-spin text-4xl text-indigo-500"></i></div>;
  }

  return (
    <div className="space-y-10 pb-24 page-transition">
      {/* High-Fidelity Summary Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricTile 
          label="Est. Monthly Churn" 
          value={`${metrics.churnRate.toFixed(1)}%`} 
          desc="Based on 14D inactivity window" 
          trend={-1.2}
          color="rose"
        />
        <MetricTile 
          label="Conversion Yield" 
          value={`${metrics.conversionToPaid.toFixed(1)}%`} 
          desc="Node conversion to paid protocols" 
          trend={2.4}
          color="emerald"
        />
        <MetricTile 
          label="Anomaly Status" 
          value={metrics.anomalies.length === 0 ? 'Optimal' : 'Flagged'} 
          desc="Neural throughput integrity" 
          trend={0}
          color={metrics.anomalies.length === 0 ? 'indigo' : 'rose'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Onboarding Funnel Visualizer */}
        <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md">
          <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-10 flex items-center gap-3">
             <i className="fas fa-filter text-indigo-500"></i> Onboarding Funnel
          </h3>
          <div className="space-y-6">
            {metrics.funnels.onboarding.map((step, i) => (
              <div key={step.label} className="relative">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{step.label}</span>
                  <span className="text-sm font-mono font-bold text-white">{step.count} Nodes ({step.conversion.toFixed(0)}%)</span>
                </div>
                <div className="h-12 bg-white/5 rounded-2xl overflow-hidden flex items-center px-4 relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${step.conversion}%` }}
                    className="absolute left-0 top-0 bottom-0 bg-indigo-600/20 border-r-4 border-indigo-600 transition-all"
                  />
                  {i > 0 && (
                    <span className="text-[9px] font-black text-rose-500 uppercase relative z-10 bg-slate-950/80 px-2 py-0.5 rounded-md border border-rose-500/20 ml-auto">
                      -{step.dropoff.toFixed(0)}% Drop
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Behavioral Segmentation Chart */}
        <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md">
          <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-10">Behavioral Distribution</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={lifecycleData}
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {lifecycleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-8">
            {lifecycleData.map((s, i) => (
              <div key={s.name} className="flex items-center gap-3 p-4 bg-white/[0.02] rounded-2xl border border-white/5">
                <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)]" style={{ backgroundColor: COLORS[i] }}></div>
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{s.name}</span>
                <span className="text-sm font-bold text-white ml-auto">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cohort Heatmap Matrix */}
      <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md overflow-x-auto">
        <div className="flex justify-between items-center mb-10">
          <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white">Retention Cohorts</h3>
          <span className="px-4 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl text-[9px] font-black tracking-widest uppercase">Estimated Activity Window</span>
        </div>
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead className="text-[10px] font-black uppercase text-slate-500 tracking-widest border-b border-white/5">
            <tr>
              <th className="p-5">Signup Period</th>
              <th className="p-5 text-center">Base Nodes</th>
              <th className="p-5 text-center">Day 1</th>
              <th className="p-5 text-center">Day 7</th>
              <th className="p-5 text-center">Day 14</th>
              <th className="p-5 text-center">Day 30</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {metrics.cohorts.map((cohort) => (
              <tr key={cohort.period} className="group hover:bg-white/[0.01] transition-colors">
                <td className="p-5 font-black text-white text-xs">{cohort.period}</td>
                <td className="p-5 text-center text-slate-400 font-mono text-[11px]">{cohort.size}</td>
                {cohort.retention.map((val, i) => (
                  <td key={i} className="p-2">
                    <div 
                      className="h-12 flex items-center justify-center rounded-2xl text-[11px] font-bold text-white transition-all hover:scale-105"
                      style={{ 
                        backgroundColor: `rgba(99, 102, 241, ${val / 100})`,
                        opacity: 0.4 + (val / 100) * 0.6,
                        border: '1px solid rgba(255,255,255,0.05)'
                      }}
                    >
                      {val.toFixed(0)}%
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Anomaly Alerts Section */}
      {metrics.anomalies.length > 0 && (
        <div className="space-y-4">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] ml-2">Intelligent Anomalies</p>
          {metrics.anomalies.map(alert => (
            <div key={alert.id} className="p-8 bg-rose-500/5 border border-rose-500/20 rounded-[40px] flex items-center gap-8 group">
              <div className="w-14 h-14 bg-rose-500/20 text-rose-500 rounded-3xl flex items-center justify-center shrink-0 shadow-lg">
                <i className="fas fa-radiation animate-pulse text-xl"></i>
              </div>
              <div>
                <div className="flex items-center gap-3">
                   <h4 className="text-white font-black uppercase text-sm tracking-widest">{alert.metric} {alert.type}</h4>
                   <span className="px-2 py-0.5 bg-rose-500 text-white rounded text-[8px] font-black">{alert.severity}</span>
                </div>
                <p className="text-slate-400 text-xs mt-1 font-medium">{alert.description}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-[9px] text-slate-600 font-mono uppercase">{new Date(alert.timestamp).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const MetricTile = ({ label, value, desc, trend, color }: any) => (
  <div className="bg-slate-950/40 p-8 rounded-[48px] border border-white/5 shadow-xl backdrop-blur-md group hover:border-indigo-500/20 transition-all">
    <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">{label}</p>
    <div className="flex items-baseline gap-4 mb-4">
      <span className={`text-4xl font-black tracking-tighter ${color === 'rose' ? 'text-rose-500' : 'text-white'}`}>{value}</span>
      {trend !== 0 && (
        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg ${trend > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </span>
      )}
    </div>
    <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest leading-relaxed">{desc}</p>
  </div>
);

export default AdminAdvancedAnalytics;