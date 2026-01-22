import React, { useState, useEffect, useMemo } from 'react';
import { User, UserNotification } from '../types';
import { userNotificationService } from '../services/userNotificationService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface NotificationInboxProps {
  user: User;
}

const NotificationInbox: React.FC<NotificationInboxProps> = ({ user }) => {
  const { t } = useTranslation();
  const [inbox, setInbox] = useState<UserNotification[]>([]);

  useEffect(() => {
    setInbox(userNotificationService.getUserNotifications(user.id));
  }, [user.id]);

  const handleMarkRead = (id: string) => {
    const updated = userNotificationService.markAsRead(user.id, id);
    setInbox(updated);
  };

  const handleMarkAll = () => {
    const updated = userNotificationService.markAllAsRead(user.id);
    setInbox(updated);
  };

  const unreadCount = useMemo(() => inbox.filter(n => !n.isRead).length, [inbox]);

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-700 pb-20 px-4">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
           <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">Neural Inbound</h2>
           <p className="text-slate-500 dark:text-slate-400 font-medium">Protocol updates and biometric alerts transmitted to your node.</p>
        </div>
        {unreadCount > 0 && (
          <button 
            onClick={handleMarkAll} 
            className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-500/20 active:scale-95 transition-all"
          >
            Acknowledge All ({unreadCount})
          </button>
        )}
      </div>

      <div className="space-y-4">
        {inbox.length === 0 ? (
          <div className="py-32 text-center opacity-30 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[64px]">
             <i className="fas fa-satellite text-6xl mb-6"></i>
             <p className="font-black uppercase tracking-[0.5em] text-xs text-slate-500 leading-loose">No active transmissions in current bandwidth.</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {inbox.map(n => (
              <motion.div 
                key={n.id} 
                layout
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.95 }}
                className={`glass-panel p-8 rounded-[40px] border flex gap-8 items-start group relative transition-all duration-500 ${
                  n.isRead 
                    ? 'border-slate-100/60 dark:border-slate-800 opacity-60' 
                    : 'border-indigo-500/40 dark:border-indigo-400/30 bg-indigo-50/5 dark:bg-indigo-500/5 shadow-lg'
                }`}
              >
                {!n.isRead && (
                  <div className="absolute top-8 right-8 w-2 h-2 rounded-full bg-indigo-600 shadow-[0_0_10px_#6366f1] animate-pulse"></div>
                )}
                
                <div className={`w-16 h-16 rounded-[28px] flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                  n.isRead 
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' 
                    : 'bg-indigo-600 text-white shadow-xl shadow-indigo-500/20'
                }`}>
                  <i className={`fas ${
                    n.channel === 'push' ? 'fa-mobile-screen' : 
                    n.channel === 'email' ? 'fa-envelope' : 
                    'fa-bolt-lightning'
                  } text-xl`}></i>
                </div>

                <div className="flex-1 space-y-2">
                   <div className="flex justify-between items-center">
                      <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase">{n.title}</h4>
                      <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                        {new Date(n.receivedAt).toLocaleDateString()} {new Date(n.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                   </div>
                   <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium text-base">
                     {n.message}
                   </p>
                   {!n.isRead && (
                     <button 
                       onClick={() => handleMarkRead(n.id)} 
                       className="pt-4 text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest hover:text-indigo-700 transition-colors flex items-center gap-2"
                     >
                       Acknowledge Protocol <i className="fas fa-arrow-right text-[8px]"></i>
                     </button>
                   )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default NotificationInbox;