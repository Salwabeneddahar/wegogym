import React, { useState, useEffect, useMemo } from 'react';
import { AdminSession, AdminRole } from '../types';
import { roleService } from '../services/roleService';
import { motion } from 'framer-motion';
import { useTranslation } from '../App';

interface AdminSecurityAccessProps {
  admin: AdminSession;
}

const AdminSecurityAccess: React.FC<AdminSecurityAccessProps> = ({ admin }) => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState<string>('--:--');
  const [activeRole, setActiveRole] = useState<AdminRole | null>(null);

  useEffect(() => {
    const roles = roleService.getRoles();
    const found = roles.find(r => r.name === admin.role.toUpperCase());
    if (found) setActiveRole(found);

    const timer = setInterval(() => {
      const now = Date.now();
      const expiry = new Date(admin.expiresAt).getTime();
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeLeft('EXPIRED');
        clearInterval(timer);
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [admin]);

  const protectedRoutes = [
    { path: '/admin/overview', level: 'MODERATOR+', status: 'ALLOWED' },
    { path: '/admin/users', level: 'ADMIN+', status: admin.role !== 'moderator' ? 'ALLOWED' : 'BLOCKED' },
    { path: '/admin/billing', level: 'SUPER_ADMIN+', status: admin.role === 'super_admin' ? 'ALLOWED' : 'BLOCKED' },
    { path: '/admin/security', level: 'SUPER_ADMIN+', status: admin.role === 'super_admin' ? 'ALLOWED' : 'BLOCKED' },
    { path: '/admin/system', level: 'SUPER_ADMIN+', status: admin.role === 'super_admin' ? 'ALLOWED' : 'BLOCKED' },
  ];

  return (
    <div className="space-y-10 pb-24 page-transition">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Session Intel */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 backdrop-blur-md shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5"><i className="fas fa-key text-8xl"></i></div>
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
               <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Current Identity Node</h3>
                  <p className="text-indigo-400 font-mono text-[10px] uppercase tracking-widest mt-1">Authenticated via {admin.ipAddress}</p>
               </div>
               <div className="px-6 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Session Integrity: High
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="space-y-1">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Admin Email</p>
                  <p className="text-white font-bold truncate">{admin.email}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Assigned Protocol</p>
                  <p className="text-indigo-400 font-black uppercase tracking-widest">{admin.role.replace('_', ' ')}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Login Sequence</p>
                  <p className="text-slate-300 font-mono text-xs">{new Date(admin.loginTime).toLocaleTimeString()}</p>
               </div>
            </div>

            <div className="mt-12 p-8 bg-black/40 rounded-[32px] border border-white/5 grid grid-cols-1 md:grid-cols-2 gap-10">
               <div>
                  <div className="flex justify-between items-center mb-4">
                     <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">T-Minus Terminus</span>
                     <span className="text-rose-500 font-mono font-bold text-xs">{timeLeft}</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                     <motion.div 
                        initial={{ width: "100%" }}
                        animate={{ width: "0%" }}
                        transition={{ duration: 28800, ease: "linear" }}
                        className="h-full bg-indigo-600"
                     />
                  </div>
               </div>
               <div>
                  <div className="flex justify-between items-center mb-4">
                     <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Last Intelligence Pulse</span>
                     <span className="text-emerald-500 font-mono font-bold text-xs">
                        {new Date(admin.lastActivity).toLocaleTimeString()}
                     </span>
                  </div>
                  <p className="text-[9px] text-slate-600 font-bold uppercase tracking-widest italic">Note: Inactivity threshold is 30 minutes.</p>
               </div>
            </div>
          </div>

          <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 backdrop-blur-md">
            <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-8 flex items-center gap-3">
               <i className="fas fa-shield-halved text-indigo-500"></i> Route Integrity Matrix
            </h3>
            <div className="space-y-3">
               {protectedRoutes.map(route => (
                  <div key={route.path} className="p-4 bg-white/[0.02] rounded-2xl border border-white/5 flex justify-between items-center group">
                     <div className="flex items-center gap-4">
                        <div className={`w-2 h-2 rounded-full ${route.status === 'ALLOWED' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-rose-500'}`}></div>
                        <span className="text-xs font-mono text-slate-300 group-hover:text-white transition-colors">{route.path}</span>
                     </div>
                     <div className="flex items-center gap-6">
                        <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Level: {route.level}</span>
                        <span className={`text-[9px] font-black uppercase tracking-widest ${route.status === 'ALLOWED' ? 'text-emerald-500' : 'text-rose-500'}`}>{route.status}</span>
                     </div>
                  </div>
               ))}
            </div>
          </div>
        </div>

        {/* Permissions Column */}
        <div className="lg:col-span-1">
          <div className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-2xl sticky top-8">
            <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-8 flex items-center gap-3">
               <i className="fas fa-list-check text-indigo-500"></i> Assigned Protocols
            </h3>
            <div className="space-y-4">
               {activeRole ? activeRole.permissions.map(perm => (
                  <div key={perm} className="p-5 bg-white/5 border border-indigo-500/10 rounded-3xl flex items-center gap-4 group">
                     <div className="w-8 h-8 rounded-xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center text-[10px] group-hover:scale-110 transition-transform">
                        <i className="fas fa-circle-check"></i>
                     </div>
                     <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-relaxed">
                        {perm.replace(/_/g, ' ')}
                     </span>
                  </div>
               )) : (
                  <div className="py-10 text-center text-slate-700 italic font-bold text-xs">No active protocols detected.</div>
               )}
            </div>
            
            <div className="mt-12 pt-8 border-t border-white/5">
               <button 
                onClick={() => window.dispatchEvent(new CustomEvent('logout'))}
                className="w-full py-4 bg-rose-500/5 text-rose-500 border border-rose-500/20 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all shadow-lg active:scale-95"
               >
                  Terminate Authority Node
               </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminSecurityAccess;