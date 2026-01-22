import React, { useState, useEffect, useMemo } from 'react';
import { SystemSetting, SettingGroup, AdminSession } from '../types';
import { apiService } from '../services/apiService';
import { platformStatusService } from '../services/platformStatusService';
import { useTranslation } from '../App';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminSystemSettingsProps {
  admin: AdminSession;
}

const GROUPS: SettingGroup[] = ['System', 'Features', 'Notifications', 'Localization', 'Theme'];

const AdminSystemSettings: React.FC<AdminSystemSettingsProps> = ({ admin }) => {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [activeGroup, setActiveGroup] = useState<SettingGroup>('System');
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const fetchSettings = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    try {
      const data = await apiService.getGranularSettings();
      setSettings(data);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleUpdateVal = (key: string, newVal: any) => {
    setSettings(prev => prev.map(s => s.key === key ? { ...s, value: newVal } : s));
    
    // SYNC with PlatformStatusService if mode changes
    if (key === 'app.mode') {
      const isOnline = newVal !== 'maintenance';
      platformStatusService.updateStatus({ isOnline });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiService.updateGranularSettings(settings, admin.adminId);
      setFeedback({ type: 'success', message: 'System protocols recalibrated successfully.' });
      setTimeout(() => setFeedback(null), 3000);
      fetchSettings();
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to sync with system core.' });
    } finally {
      setIsSaving(false);
    }
  };

  const groupSettings = useMemo(() => 
    settings.filter(s => s.group === activeGroup),
    [settings, activeGroup]
  );

  const platformMode = useMemo(() => 
    settings.find(s => s.key === 'app.mode')?.value || 'live',
    [settings]
  );

  return (
    <div className="space-y-10 pb-24 page-transition">
      {/* Subsystem Quick Status (Additive) */}
      <div className="bg-slate-950/40 p-8 rounded-[40px] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 backdrop-blur-md">
         <div className="flex items-center gap-6">
            <div className={`w-16 h-16 rounded-[24px] flex items-center justify-center text-2xl shadow-2xl ${platformMode === 'live' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'}`}>
               <i className={`fas ${platformMode === 'live' ? 'fa-globe' : 'fa-tools'}`}></i>
            </div>
            <div>
               <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Platform State</p>
               <h3 className="text-2xl font-black text-white uppercase tracking-tighter">
                  System: {platformMode === 'live' ? 'Online' : 'In Maintenance'}
               </h3>
            </div>
         </div>
         <div className="flex gap-4">
            <button 
              onClick={() => handleUpdateVal('app.mode', platformMode === 'live' ? 'maintenance' : 'live')}
              className={`px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all ${platformMode === 'live' ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'} shadow-xl active:scale-95`}
            >
               {platformMode === 'live' ? 'Activate Maintenance' : 'Restore Operations'}
            </button>
         </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Navigation Sidebar */}
        <div className="w-full lg:w-72 space-y-2 bg-slate-900/50 p-4 rounded-[32px] border border-white/5 shadow-inner">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-4 mb-4">Settings Domain</p>
          {GROUPS.map(group => (
            <button
              key={group}
              onClick={() => setActiveGroup(group)}
              className={`w-full text-left px-6 py-4 rounded-2xl transition-all duration-300 group flex items-center justify-between ${
                activeGroup === group 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="font-bold text-[11px] uppercase tracking-widest">{group}</span>
              {activeGroup === group && <i className="fas fa-chevron-right text-[10px]"></i>}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 space-y-8">
          <div className="flex justify-between items-center bg-slate-950/40 p-8 rounded-[40px] border border-white/5 backdrop-blur-md">
            <div>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{activeGroup} Controls</h3>
              <p className="text-slate-500 text-xs font-medium uppercase tracking-widest mt-1">Calibrating domain: {activeGroup.toUpperCase()}</p>
            </div>
            <div className="flex gap-4">
               <button 
                onClick={() => fetchSettings(true)}
                disabled={isRefreshing}
                className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500 hover:text-indigo-400 border border-white/5 transition-all"
               >
                 <i className={`fas fa-rotate ${isRefreshing ? 'fa-spin' : ''}`}></i>
               </button>
               <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-3"
               >
                 {isSaving ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-floppy-disk"></i>}
                 Commit Changes
               </button>
            </div>
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className={`p-6 rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] text-center border ${
                  feedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}
              >
                {feedback.message}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 gap-6">
            {groupSettings.map(setting => (
              <div key={setting.key} className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 hover:border-indigo-500/20 transition-all group shadow-sm">
                <div className="flex flex-col md:flex-row gap-8 justify-between">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-indigo-400 font-mono text-[9px] uppercase bg-indigo-400/5 px-2 py-1 rounded-md border border-indigo-400/10">{setting.key}</span>
                      <h4 className="text-lg font-black text-white tracking-tight">{setting.label}</h4>
                    </div>
                    <p className="text-sm text-slate-500 leading-relaxed font-medium">{setting.description}</p>
                    <div className="flex gap-4 pt-4 text-[9px] font-black uppercase tracking-widest text-slate-700">
                       <span>Last Updated: {new Date(setting.updatedAt).toLocaleString()}</span>
                       {setting.updatedBy && <span>By: {setting.updatedBy}</span>}
                    </div>
                  </div>

                  <div className="w-full md:w-80 flex flex-col justify-center">
                    {setting.type === 'boolean' && (
                      <button 
                        onClick={() => handleUpdateVal(setting.key, !setting.value)}
                        className={`w-full p-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-between transition-all ${
                          setting.value ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/30' : 'bg-slate-900 text-slate-600 border border-white/5'
                        }`}
                      >
                        {setting.value ? 'PROTOCOL ACTIVE' : 'PROTOCOL INACTIVE'}
                        <div className={`w-10 h-6 rounded-full p-1 relative transition-all ${setting.value ? 'bg-indigo-600' : 'bg-slate-700'}`}>
                           <div className={`w-4 h-4 bg-white rounded-full transition-all ${setting.value ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                      </button>
                    )}

                    {setting.type === 'string' && (
                      <input 
                        type="text" 
                        value={setting.value} 
                        onChange={(e) => handleUpdateVal(setting.key, e.target.value)}
                        className="w-full p-5 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner"
                      />
                    )}

                    {setting.type === 'number' && (
                      <input 
                        type="number" 
                        value={setting.value} 
                        onChange={(e) => handleUpdateVal(setting.key, parseFloat(e.target.value))}
                        className="w-full p-5 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner"
                      />
                    )}

                    {setting.type === 'json' && (
                      <textarea 
                        value={JSON.stringify(setting.value)} 
                        onChange={(e) => {
                          try {
                            const val = JSON.parse(e.target.value);
                            handleUpdateVal(setting.key, val);
                          } catch {}
                        }}
                        className="w-full p-5 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-mono text-xs outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner h-24 no-scrollbar"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div className="bg-amber-500/5 border-2 border-dashed border-amber-500/20 p-10 rounded-[56px] text-center max-w-2xl mx-auto">
        <i className="fas fa-shield-halved text-4xl text-amber-500/50 mb-6"></i>
        <h4 className="text-xl font-black text-amber-500 uppercase tracking-tighter mb-3">Operator Safety Notice</h4>
        <p className="text-xs text-slate-500 font-medium leading-relaxed uppercase tracking-widest">
          Modifying core system parameters can impact the biological synchronization of user nodes. 
          Verification of settings is logged in the permanent audit ledger.
        </p>
      </div>
    </div>
  );
};

export default AdminSystemSettings;
