import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Report, ReportStatus, ReportTargetType, ReportPriority, AdminSession, ReportReason } from '../types';
import { reportService } from '../services/reportService';
import { moderationService } from '../services/moderationService';
import { broadcaster } from '../services/broadcasterService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface AdminReportsProps {
  reports: Report[];
  admin: AdminSession;
  onRefresh: () => void;
}

const AdminReports: React.FC<AdminReportsProps> = ({ reports, admin, onRefresh }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState<'LIST' | 'REASONS' | 'SETTINGS'>('LIST');
  const [filterStatus, setFilterStatus] = useState<ReportStatus | 'ALL'>('PENDING');
  const [filterType, setFilterType] = useState<ReportTargetType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [reasons, setReasons] = useState<ReportReason[]>(reportService.getReasons());
  const [modSettings, setModSettings] = useState(reportService.getSettings());

  useEffect(() => {
    // BROADCASTER: Listen for remote report changes
    const unsub = broadcaster.subscribe('REPORT_CHANGE', () => {
      onRefresh();
    });
    return () => unsub();
  }, [onRefresh]);

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
      const matchType = filterType === 'ALL' || r.targetType === filterType;
      const matchSearch = 
        r.reporterUsername.toLowerCase().includes(searchQuery.toLowerCase()) || 
        r.reasonLabelSnapshot.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.evidenceSnapshot.username || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchType && matchSearch;
    });
  }, [reports, filterStatus, filterType, searchQuery]);

  const paginatedReports = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredReports.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredReports, currentPage]);

  const selectedReport = useMemo(() => reports.find(r => r.id === selectedReportId), [reports, selectedReportId]);

  const handleApplyAction = async (action: string, params: any = {}) => {
    if (!selectedReportId || admin.role === 'viewer') return;
    try {
      await moderationService.applyAction(selectedReportId, admin.adminId, action, params);
      setSelectedReportId(null);
      // onRefresh called via broadcaster pulse in moderationService
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExport = (format: 'CSV' | 'JSON') => {
    const data = reportService.exportReports({ status: filterStatus, type: filterType });
    const blob = new Blob([data], { type: format === 'CSV' ? 'text/csv' : 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wegogym_mod_export_${new Date().toISOString()}.${format.toLowerCase()}`;
    a.click();
  };

  const handleToggleReason = (code: string) => {
    if (admin.role !== 'super_admin') return;
    const idx = reasons.findIndex(r => r.code === code);
    if (idx === -1) return;
    const updated = [...reasons];
    updated[idx].isActive = !updated[idx].isActive;
    reportService.saveReason(updated[idx]);
    setReasons(updated);
  };

  return (
    <div className="space-y-8 pb-20 page-transition">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-4">
          <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5">
            {['LIST', 'REASONS', 'SETTINGS'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveSubTab(tab as any)}
                className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeSubTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {t(`admin.reports.subtab_${tab.toLowerCase()}`)}
              </button>
            ))}
          </div>
          
          {activeSubTab === 'LIST' && (
            <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5">
              {['ALL', 'PENDING', 'IN_REVIEW', 'RESOLVED', 'REJECTED'].map(s => (
                <button
                  key={s}
                  onClick={() => { setFilterStatus(s as any); setCurrentPage(1); }}
                  className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${filterStatus === s ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="flex gap-4">
          <button onClick={() => handleExport('CSV')} className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">{t('admin.reports.export_csv')}</button>
          <button onClick={() => handleExport('JSON')} className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">{t('admin.reports.export_json')}</button>
        </div>
      </div>

      {activeSubTab === 'LIST' && (
        <div className="space-y-6">
          <div className="relative group max-w-lg">
            <i className="fas fa-search absolute left-6 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-indigo-500 transition-colors"></i>
            <input 
              type="text" placeholder={t('admin.reports.search_placeholder')}
              className="w-full p-6 pl-16 bg-slate-900/50 border border-white/5 rounded-[32px] text-white outline-none focus:border-indigo-500/50 transition-all font-bold text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 shadow-2xl backdrop-blur-md relative">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                <tr>
                  <th className="p-8">{t('admin.reports.identification')}</th>
                  <th className="p-8">{t('admin.reports.neural_target')}</th>
                  <th className="p-8">{t('admin.reports.reason')}</th>
                  <th className="p-8">{t('admin.reports.priority')}</th>
                  <th className="p-8">{t('admin.reports.current_state')}</th>
                  <th className="p-8 text-right">{t('admin.reports.interrogate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginatedReports.length === 0 ? (
                  <tr><td colSpan={6} className="p-24 text-center text-slate-600 font-black italic uppercase tracking-[0.4em]">{t('admin.reports.no_reports')}</td></tr>
                ) : paginatedReports.map(r => (
                  <tr key={r.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="p-8">
                      <div>
                        <p className="text-white font-black text-sm uppercase tracking-tight">{r.id}</p>
                        <p className="text-slate-500 font-mono text-[9px] mt-1">{new Date(r.createdAt).toLocaleString()}</p>
                      </div>
                    </td>
                    <td className="p-8">
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 bg-slate-900 border border-white/5 rounded-lg text-[8px] font-black text-indigo-400">{r.targetType}</span>
                        <p className="text-xs font-bold text-slate-300">ID: {r.targetId.slice(0, 8)}...</p>
                      </div>
                    </td>
                    <td className="p-8">
                       <p className="text-xs font-bold text-slate-300 uppercase tracking-tight">{r.reasonLabelSnapshot}</p>
                    </td>
                    <td className="p-8">
                       <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                         r.priority === 'URGENT' ? 'bg-rose-600 text-white shadow-[0_0_15px_rgba(244,63,94,0.4)]' :
                         r.priority === 'HIGH' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' :
                         r.priority === 'MEDIUM' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                         'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                       }`}>
                         {r.priority}
                       </span>
                    </td>
                    <td className="p-8">
                      <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                        r.status === 'PENDING' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-pulse' :
                        r.status === 'IN_REVIEW' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                        r.status === 'RESOLVED' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                        'bg-slate-700/10 text-slate-500 border border-slate-700/20'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-8 text-right">
                      <button onClick={() => setSelectedReportId(r.id)} className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-500 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 transition-all">
                        <i className="fas fa-search-plus"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {filteredReports.length > ITEMS_PER_PAGE && (
              <div className="p-8 bg-white/[0.01] border-t border-white/5 flex justify-between items-center">
                 <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">
                   {t('admin.users.showing')} {paginatedReports.length} {t('admin.users.of')} {filteredReports.length}
                 </p>
                 <div className="flex gap-2">
                    <button 
                      disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}
                      className="px-4 py-2 rounded-xl bg-white/5 border border-white/5 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 disabled:opacity-20 transition-all"
                    >
                      {t('admin.users.prev')}
                    </button>
                    <button 
                      disabled={currentPage * ITEMS_PER_PAGE >= filteredReports.length} onClick={() => setCurrentPage(p => p + 1)}
                      className="px-4 py-2 rounded-xl bg-white/5 border border-white/5 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 disabled:opacity-20 transition-all"
                    >
                      {t('admin.users.next')}
                    </button>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'REASONS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {reasons.map(reason => (
             <div key={reason.code} className="bg-slate-950/40 p-8 rounded-[40px] border border-white/5 flex items-start justify-between group">
                <div className="flex-1 pr-6">
                   <div className="flex items-center gap-4 mb-4">
                      <span className="px-3 py-1 bg-slate-900 border border-white/5 rounded-lg text-[9px] font-black text-indigo-400">{reason.code}</span>
                      <h4 className="text-lg font-bold text-white uppercase tracking-tight">{reason.label}</h4>
                   </div>
                   <p className="text-sm text-slate-400 leading-relaxed mb-6">{reason.description}</p>
                   <div className="flex items-center gap-6">
                      <div>
                        <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">{t('admin.reports.severity_weight')}</p>
                        <p className="text-indigo-500 font-black text-sm">{reason.severityWeight}/5</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">{t('admin.reports.protocol_state')}</p>
                        <p className={reason.isActive ? 'text-emerald-500 font-black text-sm' : 'text-slate-600 font-black text-sm'}>{reason.isActive ? t('admin.users.status_active') : t('admin.reports.disabled')}</p>
                      </div>
                   </div>
                </div>
                <button 
                  onClick={() => handleToggleReason(reason.code)}
                  className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${reason.isActive ? 'bg-rose-600/10 text-rose-500 border border-rose-500/20 hover:bg-rose-600 hover:text-white' : 'bg-emerald-600/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-600 hover:text-white'}`}
                >
                  {reason.isActive ? t('admin.reports.deactivate') : t('admin.reports.activate')}
                </button>
             </div>
           ))}
        </div>
      )}

      {activeSubTab === 'SETTINGS' && (
        <div className="max-w-2xl bg-slate-950/40 p-12 rounded-[56px] border border-white/5 space-y-12">
           <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{t('admin.reports.mod_settings')}</h3>
           
           <div className="space-y-8">
              <div className="flex items-center justify-between group">
                 <div>
                    <h4 className="text-base font-bold text-slate-200">{t('admin.reports.autoflag_threshold')}</h4>
                    <p className="text-xs text-slate-500">{t('admin.reports.autoflag_desc')}</p>
                 </div>
                 <div className="flex items-center gap-4">
                    <input 
                      type="number" value={modSettings.autoFlagThreshold} 
                      onChange={(e) => {
                        const s = { ...modSettings, autoFlagThreshold: parseInt(e.target.value) };
                        setModSettings(s); reportService.updateSettings(s);
                      }}
                      className="w-20 bg-slate-900 border border-white/10 p-3 rounded-xl text-white font-black text-center" 
                    />
                 </div>
              </div>

              <div className="flex items-center justify-between">
                 <div>
                    <h4 className="text-base font-bold text-slate-200">{t('admin.reports.autohide')}</h4>
                    <p className="text-xs text-slate-500">{t('admin.reports.autohide_desc')}</p>
                 </div>
                 <button 
                  onClick={() => {
                    const s = { ...modSettings, autoHideEnabled: !modSettings.autoHideEnabled };
                    setModSettings(s); reportService.updateSettings(s);
                  }}
                  className={`w-14 h-8 rounded-full p-1 transition-all ${modSettings.autoHideEnabled ? 'bg-indigo-600' : 'bg-slate-800'}`}
                 >
                    <div className={`w-6 h-6 bg-white rounded-full transition-all ${modSettings.autoHideEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                 </button>
              </div>

              <div className="flex items-center justify-between">
                 <div>
                    <h4 className="text-base font-bold text-slate-200">{t('admin.reports.trust_weighting')}</h4>
                    <p className="text-xs text-slate-500">{t('admin.reports.trust_desc')}</p>
                 </div>
                 <button 
                  onClick={() => {
                    const s = { ...modSettings, trustWeightingEnabled: !modSettings.trustWeightingEnabled };
                    setModSettings(s); reportService.updateSettings(s);
                  }}
                  className={`w-14 h-8 rounded-full p-1 transition-all ${modSettings.trustWeightingEnabled ? 'bg-indigo-600' : 'bg-slate-800'}`}
                 >
                    <div className={`w-6 h-6 bg-white rounded-full transition-all ${modSettings.trustWeightingEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                 </button>
              </div>
           </div>
        </div>
      )}

      <AnimatePresence>
        {selectedReport && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-center justify-end">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSelectedReportId(null)} />
            <motion.div 
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              className="w-full max-w-2xl bg-slate-950 border-l border-white/5 h-full relative z-10 p-12 overflow-y-auto no-scrollbar shadow-2xl"
            >
              <div className="flex justify-between items-center mb-16">
                <div>
                  <h3 className="text-4xl font-black text-white tracking-tighter uppercase mb-2">{t('admin.reports.interrogation_log')}</h3>
                  <p className="text-slate-500 font-mono text-xs uppercase tracking-widest">{selectedReport.id} // {t('admin.reports.sec_cleared')}</p>
                </div>
                <button onClick={() => setSelectedReportId(null)} className="w-14 h-14 rounded-full bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center text-xl">
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-12">
                <div className="grid grid-cols-2 gap-6">
                   <div className="bg-white/[0.02] border border-white/5 p-6 rounded-[32px]">
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-2">{t('admin.reports.reporter_signature')}</p>
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs font-black">{selectedReport.reporterUsername.charAt(0)}</div>
                         <p className="text-sm font-bold text-white">{selectedReport.reporterUsername}</p>
                      </div>
                   </div>
                   <div className="bg-white/[0.02] border border-white/5 p-6 rounded-[32px]">
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-2">{t('admin.reports.target_id')}</p>
                      <p className="text-sm font-mono text-slate-300 truncate">{selectedReport.targetId}</p>
                   </div>
                </div>

                <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[40px] space-y-6">
                   <div className="flex items-center gap-4 border-b border-white/5 pb-6">
                      <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white"><i className="fas fa-file-invoice"></i></div>
                      <div>
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{t('admin.reports.evidence_payload')}</p>
                        <p className="text-lg font-bold text-white uppercase tracking-tight">{selectedReport.targetType} {t('admin.reports.incident')}</p>
                      </div>
                   </div>
                   <div className="space-y-4">
                      <p className="text-slate-400 font-mono text-xs uppercase tracking-widest">{t('admin.reports.context_snapshot')}:</p>
                      <div className="bg-black/40 p-6 rounded-3xl font-mono text-sm text-slate-300 border border-white/5 leading-relaxed">
                        {selectedReport.evidenceSnapshot.content}
                      </div>
                   </div>
                   {selectedReport.reasonText && (
                     <div className="space-y-4">
                        <p className="text-slate-400 font-mono text-xs uppercase tracking-widest">{t('admin.reports.reporter_notes')}:</p>
                        <div className="bg-black/40 p-6 rounded-3xl text-sm text-slate-300 italic border border-white/5 leading-relaxed">
                          "{selectedReport.reasonText}"
                        </div>
                     </div>
                   )}
                </div>

                <div className="space-y-6">
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] ml-2">{t('admin.reports.mod_protocol_exec')}</p>
                   
                   {selectedReport.status === 'PENDING' || selectedReport.status === 'IN_REVIEW' ? (
                     <div className="grid grid-cols-1 gap-4">
                        {selectedReport.targetType === 'USER' && (
                          <>
                             <button 
                                onClick={() => handleApplyAction('BAN_PERMANENT', { reason: "Violated community standards." })}
                                className="w-full py-6 bg-rose-500 text-white font-black rounded-3xl uppercase tracking-widest text-[11px] shadow-xl hover:bg-rose-600 transition-all flex items-center justify-center gap-4"
                             >
                               <i className="fas fa-user-slash"></i> {t('admin.users.banned_purge')}
                             </button>
                             <button 
                                onClick={() => handleApplyAction('BAN_TEMP', { duration: 7, reason: "Temporary suspension." })}
                                className="w-full py-6 bg-amber-50 text-black font-black rounded-3xl uppercase tracking-widest text-[11px] shadow-xl hover:bg-amber-100 transition-all flex items-center justify-center gap-4"
                             >
                               <i className="fas fa-clock"></i> {t('admin.reports.temp_suspension_7d')}
                             </button>
                          </>
                        )}

                        {selectedReport.targetType === 'POST' && (
                          <>
                             <button 
                                onClick={() => handleApplyAction('REMOVE')}
                                className="w-full py-6 bg-rose-500 text-white font-black rounded-3xl uppercase tracking-widest text-[11px] shadow-xl hover:bg-rose-600 transition-all flex items-center justify-center gap-4"
                             >
                               <i className="fas fa-trash"></i> {t('admin.reports.delete_payload')}
                             </button>
                             <button 
                                onClick={() => handleApplyAction('HIDE')}
                                className="w-full py-6 bg-indigo-600 text-white font-black rounded-3xl uppercase tracking-widest text-[11px] shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-4"
                             >
                               <i className="fas fa-eye-slash"></i> {t('admin.reports.hide_from_feed')}
                             </button>
                          </>
                        )}

                        <div className="h-px bg-white/5 my-4"></div>
                        <button 
                          onClick={() => reportService.updateReportStatus(selectedReport.id, 'REJECTED', admin.adminId, 'Node verified compliant.')}
                          className="w-full py-4 border-2 border-slate-800 text-slate-500 hover:text-white hover:border-slate-700 font-black rounded-3xl uppercase tracking-widest text-[10px] transition-all"
                        >
                          {t('admin.reports.reject_report')}
                        </button>
                     </div>
                   ) : (
                     <div className="p-10 bg-white/[0.02] border border-emerald-500/20 rounded-[40px] text-center">
                        <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6"><i className="fas fa-check-double text-2xl"></i></div>
                        <h4 className="text-xl font-bold text-white uppercase tracking-tight mb-2">{t('admin.reports.interrogation_complete')}</h4>
                        <p className="text-slate-500 text-xs font-medium uppercase tracking-widest">{t('admin.reports.outcome')}: {selectedReport.resolutionAction}</p>
                     </div>
                   )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminReports;
