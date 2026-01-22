
import React, { useState, useMemo } from 'react';
import { AdminLog, LogSeverity, UserRole } from '../types';
import { auditLogService } from '../services/auditLogService';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminAuditLedgerProps {
  logs: AdminLog[];
  onRefresh: () => void;
}

const AdminAuditLedger: React.FC<AdminAuditLedgerProps> = ({ logs, onRefresh }) => {
  const [idFilter, setIdFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState<LogSeverity | 'ALL'>('ALL');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');

  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const matchId = 
        l.adminEmail.toLowerCase().includes(idFilter.toLowerCase()) || 
        (l.targetId || '').toLowerCase().includes(idFilter.toLowerCase());
      const matchSeverity = severityFilter === 'ALL' || l.severity === severityFilter;
      const matchRole = roleFilter === 'all' || l.adminRole === roleFilter;
      return matchId && matchSeverity && matchRole;
    });
  }, [logs, idFilter, severityFilter, roleFilter]);

  const handleExport = () => {
    const csv = auditLogService.exportToCSV(filteredLogs);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wegogym_audit_export_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-8 pb-24 page-transition">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-2 relative group">
          <i className="fas fa-search absolute left-6 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-indigo-500 transition-colors"></i>
          <input 
            type="text" placeholder="Scan Entity (Admin ID or Target Node)..."
            className="w-full p-5 pl-16 bg-slate-900/50 border border-white/5 rounded-[28px] text-white outline-none focus:border-indigo-500/50 transition-all font-bold text-xs"
            value={idFilter}
            onChange={(e) => setIdFilter(e.target.value)}
          />
        </div>
        
        <select 
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as any)}
          className="bg-slate-900/50 border border-white/5 rounded-[24px] px-6 py-4 text-white font-black text-[10px] uppercase tracking-widest outline-none hover:border-indigo-500/30"
        >
           <option value="ALL">All Severities</option>
           <option value="LOW">Low (Sync)</option>
           <option value="MEDIUM">Medium (Calibrate)</option>
           <option value="HIGH">High (Admin/Tier-1)</option>
           <option value="CRITICAL">Critical (Breach)</option>
        </select>

        <button 
          onClick={handleExport}
          className="bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3"
        >
          <i className="fas fa-download"></i> Export Compliance CSV
        </button>
      </div>

      <div className="bg-slate-950/40 rounded-[48px] border border-white/5 shadow-2xl backdrop-blur-md relative overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
            <tr>
              <th className="p-8">Incident Type</th>
              <th className="p-8">Actor</th>
              <th className="p-8">Target Node</th>
              <th className="p-8">Mutation details</th>
              <th className="p-8 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-medium">
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={5} className="p-24 text-center text-slate-600 font-black italic uppercase tracking-[0.4em]">Audit buffer clear. No matching protocols.</td></tr>
            ) : filteredLogs.map(log => (
              <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                <td className="p-8">
                   <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        log.severity === 'CRITICAL' ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]' : 
                        log.severity === 'HIGH' ? 'bg-orange-500 shadow-[0_0_12px_#f59e0b]' :
                        log.severity === 'MEDIUM' ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' :
                        'bg-indigo-500'
                      }`}></div>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${
                        log.severity === 'CRITICAL' ? 'text-rose-400' : 'text-slate-300'
                      }`}>{log.action.replace(/_/g, ' ')}</span>
                   </div>
                </td>
                <td className="p-8">
                   <p className="text-xs text-white font-bold">{log.adminEmail}</p>
                   <p className="text-[8px] text-indigo-400 uppercase font-black">{log.adminRole}</p>
                </td>
                <td className="p-8 font-mono text-[10px] text-slate-500 uppercase">{log.targetId || 'SYSTEM'}</td>
                <td className="p-8">
                   <p className="text-[10px] text-slate-400 leading-relaxed max-w-sm line-clamp-2 italic">
                    {log.details || 'Baseline telemetry record.'}
                   </p>
                </td>
                <td className="p-8 text-right font-mono text-[9px] text-slate-600 uppercase">
                   {new Date(log.timestamp).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminAuditLedger;
