import React, { useState, useEffect, useMemo } from 'react';
import { User, UserRole, AccountStatus } from '../types';
import { adminUserService } from '../services/adminUserService';
import { adminAuthService } from '../services/adminAuthService';
import { roleService } from '../services/roleService';
import { accessControlService } from '../services/accessControlService';
import { auditLogService } from '../services/auditLogService';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminManagementProps {
  onRefresh: () => void;
}

const AdminManagement: React.FC<AdminManagementProps> = ({ onRefresh }) => {
  const [admins, setAdmins] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
  
  const currentAdmin = adminAuthService.getSession();
  const roles = roleService.getRoles();
  const hierarchy = roleService.getRoleHierarchy();

  const fetchAdmins = async () => {
    setIsLoading(true);
    try {
      const all = await adminUserService.getAllUsers();
      // Admins are nodes with admin-level roles
      setAdmins(all.filter(u => ['owner', 'super_admin', 'admin', 'moderator'].includes(u.role || 'user')));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchAdmins(); }, []);

  const handleRoleMutation = async (targetId: string, newRole: UserRole) => {
    const target = admins.find(a => a.id === targetId);
    if (!target) return;

    if (!accessControlService.canModifyUser(target.role || 'user')) {
      alert("Hierarchy Breach: Your authority level is insufficient to modify this node.");
      return;
    }

    if (!confirm(`Confirm authority mutation for ${target.username} to ${newRole.toUpperCase()}?`)) return;

    try {
      await adminUserService.changeUserRole(targetId, newRole);
      auditLogService.logAction('HIERARCHY_MUTATION', targetId, `Role re-assigned from ${target.role} to ${newRole}`, 'WARNING');
      fetchAdmins();
      onRefresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleStatusMutation = async (targetId: string, newStatus: AccountStatus) => {
    const target = admins.find(a => a.id === targetId);
    if (!target) return;

    if (!accessControlService.canModifyUser(target.role || 'user')) {
      alert("Hierarchy Breach: Insufficient authority.");
      return;
    }

    const reason = prompt("State reason for authority termination/suspension:");
    if (!reason) return;

    try {
      await adminUserService.setUserAccountStatus(targetId, newStatus, reason);
      fetchAdmins();
      onRefresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-10 pb-24 page-transition">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Admin Node Registry */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 shadow-2xl backdrop-blur-md">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                <tr>
                  <th className="p-8">Identity Node</th>
                  <th className="p-8">Protocol Level</th>
                  <th className="p-8">Sync Status</th>
                  <th className="p-8 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {admins.map(admin => (
                  <tr key={admin.id} className={`hover:bg-white/[0.02] transition-colors group cursor-pointer ${selectedAdmin?.id === admin.id ? 'bg-indigo-50/5' : ''}`} onClick={() => setSelectedAdmin(admin)}>
                    <td className="p-8">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-white shadow-lg uppercase ${admin.role === 'owner' ? 'bg-rose-600' : 'bg-indigo-600'}`}>
                           {admin.username.charAt(0)}
                        </div>
                        <div>
                          <p className="text-white font-bold">{admin.username}</p>
                          <p className="text-slate-500 font-mono text-[9px] uppercase">{admin.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-8">
                       <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                         admin.role === 'owner' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 
                         admin.role === 'super_admin' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 
                         'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                       }`}>
                         {admin.role?.replace('_', ' ')}
                       </span>
                    </td>
                    <td className="p-8">
                       <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${admin.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{admin.status}</span>
                       </div>
                    </td>
                    <td className="p-8 text-right">
                       <i className={`fas fa-chevron-right text-slate-800 group-hover:text-indigo-500 transition-all ${selectedAdmin?.id === admin.id ? 'translate-x-2' : ''}`}></i>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Node Interrogation & Control */}
        <div className="lg:col-span-1">
          <AnimatePresence mode="wait">
            {selectedAdmin ? (
              <motion.div 
                key={selectedAdmin.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-2xl backdrop-blur-md sticky top-8"
              >
                <div className="flex justify-between items-start mb-10">
                   <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Node Control</h3>
                   <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest text-right">
                      Joined Platform<br/>{new Date(selectedAdmin.created_at).toLocaleDateString()}
                   </div>
                </div>

                <div className="space-y-10">
                   {/* Level Indicator */}
                   <div className="p-6 bg-white/5 border border-white/10 rounded-3xl">
                      <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-4 text-center">Power Hierarchy Level</p>
                      <div className="flex justify-center items-center gap-2">
                         <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                            <motion.div 
                               initial={{ width: 0 }}
                               animate={{ width: `${hierarchy[selectedAdmin.role?.toUpperCase() || 'USER']}%` }}
                               className={`h-full ${selectedAdmin.role === 'owner' ? 'bg-rose-600' : 'bg-indigo-600'}`}
                            />
                         </div>
                         <span className="text-white font-mono font-bold text-xs">{hierarchy[selectedAdmin.role?.toUpperCase() || 'USER']}</span>
                      </div>
                   </div>

                   {/* Authority Mutation */}
                   <section className="space-y-4">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Change Identity Protocol</p>
                      <div className="grid grid-cols-1 gap-2">
                         {(['admin', 'super_admin', 'owner'] as UserRole[]).map(r => {
                           const canAssign = accessControlService.canModifyUser(selectedAdmin.role || 'user') && 
                                           (hierarchy[currentAdmin?.role.toUpperCase() || ''] > hierarchy[r.toUpperCase()]);
                           // Edge case: OWNER can assign anything. 
                           const isOwnerAction = currentAdmin?.role === 'owner';
                           
                           return (
                             <button 
                                key={r}
                                onClick={() => handleRoleMutation(selectedAdmin.id, r)}
                                disabled={selectedAdmin.role === r || (!isOwnerAction && !canAssign)}
                                className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center justify-between group ${
                                  selectedAdmin.role === r 
                                    ? 'bg-indigo-600/20 border-indigo-500 text-white' 
                                    : 'bg-white/5 border-white/5 text-slate-500 hover:bg-white/10 disabled:opacity-20 disabled:cursor-not-allowed'
                                }`}
                             >
                                <span className="font-black uppercase text-[10px] tracking-widest">{r.replace('_', ' ')}</span>
                                {selectedAdmin.role === r && <i className="fas fa-check-circle"></i>}
                             </button>
                           );
                         })}
                      </div>
                   </section>

                   {/* Access Restrictions */}
                   <section className="space-y-4">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Restriction Protocols</p>
                      <div className="grid grid-cols-2 gap-3">
                         <button 
                            onClick={() => handleStatusMutation(selectedAdmin.id, selectedAdmin.status === 'Active' ? 'Suspended' : 'Active')}
                            disabled={selectedAdmin.role === 'owner' || !accessControlService.canModifyUser(selectedAdmin.role || 'user')}
                            className="py-4 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-amber-500 hover:text-black transition-all disabled:opacity-20"
                         >
                            {selectedAdmin.status === 'Active' ? 'Suspend' : 'Unsuspend'}
                         </button>
                         <button 
                            onClick={() => handleStatusMutation(selectedAdmin.id, 'Banned')}
                            disabled={selectedAdmin.role === 'owner' || !accessControlService.canModifyUser(selectedAdmin.role || 'user')}
                            className="py-4 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-2xl font-black uppercase text-[9px] tracking-widest hover:bg-rose-500 hover:text-white transition-all disabled:opacity-20"
                         >
                            Termimate Node
                         </button>
                      </div>
                   </section>

                   {/* Effective Permissions Matrix */}
                   <section className="space-y-4 pt-6 border-t border-white/5">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Effective Permission Matrix</p>
                      <div className="grid grid-cols-2 gap-2">
                         {roles.find(r => r.name === selectedAdmin.role?.toUpperCase())?.permissions.slice(0, 8).map(p => (
                            <div key={p} className="p-2 bg-indigo-500/5 rounded-lg border border-indigo-500/10 text-[8px] font-bold text-slate-400 uppercase truncate">
                               <i className="fas fa-shield mr-2 text-indigo-500"></i> {p.replace(/_/g, ' ')}
                            </div>
                         ))}
                      </div>
                   </section>
                </div>
              </motion.div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-20 bg-slate-950/20 rounded-[56px] border-2 border-dashed border-white/5 text-center">
                <i className="fas fa-user-shield text-6xl text-slate-800 mb-6"></i>
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-relaxed">Select an administrative identity node to modify authority parameters.</p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};

export default AdminManagement;