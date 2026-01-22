
import React, { useState, useEffect } from 'react';
import { AdminRole, Permission, AdminSession, UserRole } from '../types';
import { roleService } from '../services/roleService';
import { permissionService } from '../services/permissionService';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminRolesManagerProps {
  admin: AdminSession;
}

const ROLE_DESCRIPTIONS: Record<string, string> = {
  'OWNER': 'Root Authority. Immutable access to central system parameters, financial vaults, and security kernels.',
  'SUPER_ADMIN': 'Advanced Operations. Authorized for cross-departmental signatures, node purging, and role calibration.',
  'ADMIN': 'Standard Controller. Operational focus on user interaction, content lifecycle, and baseline telemetry.',
  'MODERATOR': 'Safety Protocol. Primary focus on community signal monitoring and content hygiene.'
};

const AdminRolesManager: React.FC<AdminRolesManagerProps> = ({ admin }) => {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [activeTab, setActiveTab] = useState<'CARDS' | 'MATRIX'>('MATRIX');

  useEffect(() => {
    setRoles(roleService.getRoles());
    setPermissions(permissionService.getPermissions());
  }, []);

  const handleTogglePermission = (roleId: string, permKey: string) => {
    if (admin.role !== 'owner') {
      alert("Hierarchy Breach: Only the system Owner can recalibrate the Authority Matrix.");
      return;
    }
    const role = roles.find(r => r.id === roleId);
    if (!role || role.name === 'OWNER') return;

    let updatedPerms = [...role.permissions];
    if (updatedPerms.includes(permKey)) {
      updatedPerms = updatedPerms.filter(k => k !== permKey);
    } else {
      updatedPerms.push(permKey);
    }

    roleService.updateRole(roleId, { permissions: updatedPerms });
    setRoles(roleService.getRoles());
  };

  return (
    <div className="space-y-10 pb-24 page-transition">
      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5 w-fit">
        {['CARDS', 'MATRIX'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-8 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {tab === 'CARDS' ? 'Role Definitions' : 'Protocol Matrix'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'CARDS' ? (
          <motion.div key="cards" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {roles.map(role => (
              <div key={role.id} className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-2xl backdrop-blur-md relative group overflow-hidden">
                <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:scale-110 transition-transform"><i className="fas fa-id-badge text-8xl"></i></div>
                <div className="flex items-center gap-6 mb-8">
                   <div className="w-16 h-16 rounded-3xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center font-black text-2xl border border-indigo-500/20">{role.name.charAt(0)}</div>
                   <div>
                      <h4 className="text-2xl font-black text-white uppercase tracking-tighter">{role.name.replace(/_/g, ' ')}</h4>
                      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">{role.isSystemRole ? 'System Immutable' : 'Custom Protocol'}</p>
                   </div>
                </div>
                <p className="text-slate-400 font-medium leading-relaxed italic mb-8">"{ROLE_DESCRIPTIONS[role.name] || 'Custom operational profile.'}"</p>
                <div className="pt-8 border-t border-white/5 flex flex-wrap gap-2">
                   {role.permissions.map(p => (
                     <span key={p} className="px-3 py-1.5 bg-white/5 rounded-xl text-[8px] font-bold text-slate-500 uppercase tracking-widest">{p.replace(/_/g, ' ')}</span>
                   ))}
                </div>
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div key="matrix" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-slate-950/40 rounded-[56px] border border-white/5 shadow-2xl backdrop-blur-md overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
               <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                  <tr>
                    <th className="p-10 w-96">System Protocol / Authorization</th>
                    {roles.map(role => (
                      <th key={role.id} className="p-10 text-center">{role.name.replace(/_/g, ' ')}</th>
                    ))}
                  </tr>
               </thead>
               <tbody className="divide-y divide-white/5">
                  {permissions.map(perm => (
                    <tr key={perm.id} className="hover:bg-white/[0.01] transition-colors group">
                       <td className="p-10">
                          <div>
                             <p className="text-white font-black text-sm uppercase tracking-tight">{perm.key.replace(/_/g, ' ')}</p>
                             <p className="text-slate-600 text-[9px] font-medium mt-1 uppercase tracking-widest">{perm.category}</p>
                          </div>
                       </td>
                       {roles.map(role => {
                         const hasPerm = role.permissions.includes(perm.key) || role.name === 'OWNER';
                         const isImmutable = role.name === 'OWNER' || role.name === 'SUPER_ADMIN';
                         return (
                           <td key={role.id} className="p-10 text-center">
                              <button 
                                onClick={() => handleTogglePermission(role.id, perm.key)}
                                disabled={isImmutable}
                                className={`w-14 h-7 rounded-full p-1 transition-all relative ${hasPerm ? 'bg-indigo-600 shadow-[0_0_15px_rgba(99,102,241,0.4)]' : 'bg-slate-800'}`}
                              >
                                 <motion.div 
                                  animate={{ x: hasPerm ? 28 : 0 }}
                                  className={`w-5 h-5 rounded-full transition-all ${isImmutable ? 'bg-slate-300' : 'bg-white'}`}
                                 />
                              </button>
                              <div className="mt-2">
                                <span className={`text-[8px] font-black uppercase tracking-widest ${hasPerm ? 'text-indigo-400' : 'text-slate-700'}`}>
                                  {hasPerm ? 'ACTIVE' : 'LOCKED'}
                                </span>
                              </div>
                           </td>
                         );
                       })}
                    </tr>
                  ))}
               </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="max-w-2xl bg-indigo-600/5 border-2 border-dashed border-indigo-500/20 p-10 rounded-[56px] text-center mx-auto">
         <i className="fas fa-lock-open text-4xl text-indigo-500/50 mb-6"></i>
         <h4 className="text-xl font-black text-indigo-400 uppercase tracking-tighter mb-3">Enterprise Access Policy</h4>
         <p className="text-xs text-slate-500 font-medium leading-relaxed">
           Administrative tiers are enforced via cryptographic heartbeats. Modifying core permissions 
           initiates an immediate security audit of all linked identity nodes.
         </p>
      </div>
    </div>
  );
};

export default AdminRolesManager;
