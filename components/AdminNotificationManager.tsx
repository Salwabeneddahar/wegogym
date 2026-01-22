import React, { useState, useEffect, useMemo } from 'react';
import { Notification, NotificationChannel, NotificationTarget, NotificationLog, User } from '../types';
import { notificationService } from '../services/notificationService';
import { adminUserService } from '../services/adminUserService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

const AdminNotificationManager: React.FC = () => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState<'COMPOSE' | 'HISTORY'>('COMPOSE');
  const [users, setUsers] = useState<User[]>([]);
  const [history, setHistory] = useState<Notification[]>([]);
  const [logs, setLogs] = useState<NotificationLog[]>([]);

  // Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>('in-app');
  const [target, setTarget] = useState<NotificationTarget>('all');
  const [targetUserId, setTargetUserId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    adminUserService.getAllUsers().then(setUsers);
    refreshHistory();
  }, []);

  const refreshHistory = () => {
    setHistory(notificationService.getHistory());
    setLogs(notificationService.getLogs());
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      await notificationService.dispatch(title, message, channel, target, scheduledAt || undefined, targetUserId || undefined);
      setTitle(''); setMessage(''); setScheduledAt(''); setTargetUserId('');
      alert("Notification dispatched to protocol queue.");
      refreshHistory();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-8 page-transition pb-24">
      {/* Sub-Navigation */}
      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5 w-fit">
        {['COMPOSE', 'HISTORY'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveSubTab(tab as any)}
            className={`px-8 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeSubTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'COMPOSE' ? (
          <motion.div 
            key="compose" 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }}
            className="max-w-3xl bg-slate-950/40 p-10 rounded-[48px] border border-white/5 backdrop-blur-md shadow-2xl"
          >
            <form onSubmit={handleSend} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Protocol Title</label>
                  <input 
                    type="text" 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    required 
                    placeholder="System Maintenance, New Feature..."
                    className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none focus:border-indigo-500/50" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Channel</label>
                  <select 
                    value={channel} 
                    onChange={e => setChannel(e.target.value as any)} 
                    className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none"
                  >
                    <option value="in-app">In-App (Neural)</option>
                    <option value="email">Email Relay (SMTP)</option>
                    <option value="push">Push Pulse (FCM)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Payload Message</label>
                <textarea 
                  value={message} 
                  onChange={e => setMessage(e.target.value)} 
                  required 
                  placeholder="Enter the notification payload..."
                  className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none focus:border-indigo-500/50 h-32 no-scrollbar resize-none" 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Recruitment Target</label>
                  <select 
                    value={target} 
                    onChange={e => setTarget(e.target.value as any)} 
                    className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none"
                  >
                    <option value="all">Global (All Nodes)</option>
                    <option value="premium">Premium Protocol Tier</option>
                    <option value="specific">Specific Node Identifier</option>
                  </select>
                </div>
                {target === 'specific' && (
                  <div className="space-y-2 animate-in slide-in-from-left-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Node Selector</label>
                    <select 
                      value={targetUserId} 
                      onChange={e => setTargetUserId(e.target.value)} 
                      required
                      className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none"
                    >
                       <option value="">Select User Node...</option>
                       {users.map(u => <option key={u.id} value={u.id}>{u.username} ({u.id.slice(0, 8)})</option>)}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Scheduled Deployment (Optional)</label>
                 <input 
                  type="datetime-local" 
                  value={scheduledAt} 
                  onChange={e => setScheduledAt(e.target.value)} 
                  className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none" 
                 />
              </div>

              <button 
                type="submit" 
                disabled={isSending} 
                className="w-full py-5 bg-indigo-600 text-white rounded-3xl font-black uppercase text-[11px] tracking-widest shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
              >
                {isSending ? <i className="fas fa-atom fa-spin mr-2"></i> : <i className="fas fa-paper-plane mr-2"></i>}
                {scheduledAt ? 'Queue for Deployment' : 'Dispatch Immediate Protocol'}
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div 
            key="history" 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="space-y-6"
          >
            {history.length === 0 ? (
              <div className="py-32 text-center bg-slate-950/40 rounded-[56px] border-2 border-dashed border-white/5">
                <i className="fas fa-history text-6xl text-slate-800 mb-6"></i>
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Protocol history ledger clear.</p>
              </div>
            ) : history.map(h => {
              const log = logs.find(l => l.notificationId === h.id);
              return (
                <div key={h.id} className="bg-slate-950/40 p-8 rounded-[48px] border border-white/5 group hover:border-indigo-500/30 transition-all shadow-lg">
                   <div className="flex justify-between items-start mb-6">
                      <div>
                         <div className="flex items-center gap-4 mb-2">
                            <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${
                               h.status === 'sent' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            }`}>{h.status}</span>
                            <h4 className="text-xl font-black text-white tracking-tight uppercase">{h.title}</h4>
                         </div>
                         <p className="text-slate-400 font-medium text-sm leading-relaxed max-w-2xl">{h.message}</p>
                      </div>
                      <div className="text-right">
                         <span className="px-3 py-1 bg-white/5 rounded-lg text-[9px] font-mono text-slate-500 uppercase">{h.channel}</span>
                      </div>
                   </div>
                   <div className="flex flex-wrap gap-10 pt-6 border-t border-white/5">
                      <HistoryStat label="Deployment Target" value={h.target.toUpperCase()} />
                      <HistoryStat label="Creation Cycle" value={new Date(h.createdAt).toLocaleDateString()} />
                      <HistoryStat label="Reach" value={log ? `${log.recipientsCount} Nodes` : 'Pending'} />
                      <HistoryStat label="Protocol ID" value={h.id} mono />
                   </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const HistoryStat = ({ label, value, mono }: any) => (
  <div>
    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">{label}</p>
    <p className={`text-[10px] font-bold text-slate-300 uppercase tracking-tight ${mono ? 'font-mono' : ''}`}>{value}</p>
  </div>
);

export default AdminNotificationManager;