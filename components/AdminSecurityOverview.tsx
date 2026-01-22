
import React, { useState, useEffect } from 'react';
import { AdminSession, AdminLog } from '../types';
import { auditLogService } from '../services/auditLogService';
import { adminAuthService } from '../services/adminAuthService';
import { motion } from 'framer-motion';

const AdminSecurityOverview: React.FC = () => {
  const currentSession = adminAuthService.getSession();
  const [criticalLogs, setCriticalLogs] = useState<AdminLog[]>([]);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const logs = auditLogService.getLogs();
    setCriticalLogs(logs.filter(l => l.severity === 'HIGH' || l.severity === 'CRITICAL').slice(0, 10));

    const timer = setInterval(() => {
      if (!currentSession) return;
      const expiry = new Date(currentSession.expiresAt).getTime();
      const now = Date.now();
      const diff = expiry - now;
      if (diff <= 0) setTimeLeft('EXPIRED');
      else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [currentSession]);

  return (
    <div className="space-y-10 pb-20 page-transition">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Session Status Card */}
        <div className="lg:col-span-2 bg-slate-950/40 p-10 rounded-[56px] border border-white/5 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5"><i className="fas fa-shield-halved text-9xl"></i></div>
          
          <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-10 flex items-center gap-4">
            <i className="fas fa-fingerprint text-indigo-500"></i> Active Identity Protocol
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <SecurityField label="Authenticated Node" value={currentSession?.email || 'N/A'} />
              <SecurityField label="Assigned Authority" value={currentSession?.role?.toUpperCase() || 'N/A'} color="text-indigo-400" />
              <SecurityField label="Ingress Point (IP)" value={currentSession?.ipAddress || 'Internal'} />
            </div>
            
            <div className="bg-white/5 rounded-[40px] p-8 border border-white/5 flex flex-col items-center justify-center text-center">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Session Terminus</p>
              <div className="text-5xl font-black text-white tracking-tighter mb-4">{timeLeft}</div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: '100%' }}
                  animate={{ width: '0%' }}
                  transition={{ duration: 3600, ease: 'linear' }}
                  className="h-full bg-indigo-500"
                />
              </div>
              <p className="text-[9px] text-slate-500 mt-4 uppercase font-bold">Auto-termination logic active</p>
            </div>
          </div>
        </div>

        {/* Global Security Metrics */}
        <div className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-xl">
          <h4 className="text-xl font-black text-white uppercase tracking-tighter mb-8">System Fortification</h4>
          <div className="space-y-4">
            <FortificationItem label="Active Admin Sessions" value="03" status="OPTIMAL" />
            <FortificationItem label="RBAC Integrity" value="VERIFIED" status="OPTIMAL" />
            <FortificationItem label="2FA Protocol" value="INACTIVE" status="WARNING" subtext="Coming Soon" />
            <FortificationItem label="Entropy Level" value="HIGH" status="OPTIMAL" />
          </div>
        </div>
      </div>

      {/* Critical Audit Stream */}
      <div className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-2xl backdrop-blur-md">
        <div className="flex justify-between items-center mb-10">
           <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white flex items-center gap-3">
             <i className="fas fa-radiation text-rose-500"></i> Critical Incident Ledger
           </h3>
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Last 10 Anomalies</span>
        </div>
        
        <div className="space-y-3">
          {criticalLogs.length === 0 ? (
            <div className="py-20 text-center text-slate-700 font-black uppercase tracking-[0.5em] italic">No high-severity mutations detected.</div>
          ) : criticalLogs.map(log => (
            <div key={log.id} className="p-6 bg-rose-500/5 rounded-3xl border border-rose-500/10 flex items-center justify-between group hover:border-rose-500/30 transition-all">
              <div className="flex items-center gap-6">
                <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-lg"><i className="fas fa-triangle-exclamation"></i></div>
                <div>
                  <p className="text-xs font-black text-white uppercase tracking-widest">{log.action.replace(/_/g, ' ')}</p>
                  <p className="text-[10px] text-slate-500 font-medium">{log.adminEmail} • {new Date(log.timestamp).toLocaleString()}</p>
                </div>
              </div>
              <div className="text-right">
                 <p className="text-[9px] font-mono text-rose-400 bg-rose-400/10 px-3 py-1 rounded-full uppercase">{log.severity}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const SecurityField = ({ label, value, color = 'text-white' }: any) => (
  <div className="space-y-1">
    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
    <p className={`text-base font-bold ${color} truncate`}>{value}</p>
  </div>
);

const FortificationItem = ({ label, value, status, subtext }: any) => (
  <div className="p-5 bg-white/[0.02] rounded-3xl border border-white/5 flex items-center justify-between">
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
      {subtext && <p className="text-[8px] font-bold text-indigo-500 uppercase mt-0.5">{subtext}</p>}
    </div>
    <div className="text-right">
      <p className={`text-xs font-black ${status === 'OPTIMAL' ? 'text-emerald-500' : 'text-amber-500'}`}>{value}</p>
    </div>
  </div>
);

export default AdminSecurityOverview;
