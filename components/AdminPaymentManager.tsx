import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AdminSession, Payment, PaymentLog, Refund, RevenueSummary, Invoice } from '../types';
import { paymentService } from '../services/paymentService';
import { refundService } from '../services/refundService';
import { invoiceService } from '../services/invoiceService';
import { revenueService } from '../services/revenueService';
import { broadcaster } from '../services/broadcasterService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface AdminPaymentManagerProps {
  admin: AdminSession;
}

const AdminPaymentManager: React.FC<AdminPaymentManagerProps> = ({ admin }) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState<'SUMMARY' | 'LOGS' | 'REFUNDS'>('SUMMARY');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [logs, setLogs] = useState<PaymentLog[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [revenue, setRevenue] = useState<RevenueSummary | null>(null);

  const fetchData = useCallback(() => {
    setPayments(paymentService.getPayments());
    setLogs(paymentService.getLogs());
    setRefunds(refundService.getRefunds());
    setRevenue(revenueService.getRevenueSummary());
  }, []);

  useEffect(() => { 
    fetchData(); 
    
    // BROADCASTER: Global Listener for Financial Mutations
    const unsub = broadcaster.subscribe('FINANCIAL_CHANGE', fetchData);
    return () => unsub();
  }, [fetchData]);

  const handleApproveRefund = async (id: string) => {
    if (!confirm("Confirm fiscal reversal? This will terminate the user's current subscription and revert their plan to Free.")) return;
    
    try {
      await refundService.approveRefund(id, admin.adminId);
      // fetchData() is called internally by handleApproveRefund emitting FINANCIAL_CHANGE,
      // but we call it here as well for local component state immediate sync.
      fetchData();
    } catch (err: any) {
      console.error("[AdminPaymentManager] Approval Protocol Failure:", err);
      alert("Fiscal reversal failed: " + err.message);
    }
  };

  const handleRejectRefund = async (id: string) => {
    const reason = prompt("Enter rejection reason for the user (Optional):");
    try {
      await refundService.rejectRefund(id, admin.adminId, reason || undefined);
      fetchData();
    } catch (err: any) {
      alert("Protocol rejection failure: " + err.message);
    }
  };

  return (
    <div className="space-y-8 page-transition pb-24">
      {/* Sub-Navigation */}
      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5 w-fit">
        {['SUMMARY', 'LOGS', 'REFUNDS'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveSubTab(tab as any)}
            className={`px-6 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeSubTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'SUMMARY' && revenue && (
          <motion.div key="summary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <FinanceCard label="Total Revenue" value={`$${revenue.totalRevenue.toLocaleString()}`} icon="fa-vault" color="emerald" />
                <FinanceCard label="Monthly Velocity" value={`$${revenue.monthlyRevenue.toLocaleString()}`} icon="fa-chart-line" color="indigo" />
                <FinanceCard label="Reversed Capital" value={`$${revenue.totalRefunds.toLocaleString()}`} icon="fa-rotate-left" color="rose" />
                <FinanceCard label="Net Treasury" value={`$${revenue.netIncome.toLocaleString()}`} icon="fa-sack-dollar" color="amber" />
             </div>

             <div className="bg-slate-950/40 p-10 rounded-[48px] border border-white/5 backdrop-blur-md">
                <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white mb-8">Recent Successful Protocols</h3>
                <div className="space-y-4">
                   {payments.filter(p => p.status === 'success').slice(0, 5).map(p => (
                     <div key={p.id} className="p-5 bg-white/[0.02] rounded-3xl border border-white/5 flex justify-between items-center group">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center"><i className="fas fa-check"></i></div>
                           <div>
                              <p className="text-white font-bold text-sm tracking-tight">{p.id}</p>
                              <p className="text-slate-500 text-[9px] font-mono uppercase">{p.userId}</p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className="text-white font-black text-lg">${p.amount}</p>
                           <p className="text-slate-600 text-[8px] uppercase font-bold">{new Date(p.createdAt).toLocaleDateString()}</p>
                        </div>
                     </div>
                   ))}
                </div>
             </div>
          </motion.div>
        )}

        {activeSubTab === 'LOGS' && (
          <motion.div key="logs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 shadow-2xl backdrop-blur-md">
             <table className="w-full text-left border-collapse">
                <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                   <tr>
                      <th className="p-8">Sequence Pulse</th>
                      <th className="p-8">Identity Node</th>
                      <th className="p-8">Fiscal Mutation</th>
                      <th className="p-8">Transition Scope</th>
                      <th className="p-8 text-right">Accounting State</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                   {logs.length === 0 ? (
                     <tr><td colSpan={5} className="p-24 text-center text-slate-600 italic uppercase font-black tracking-widest">Financial ledger clear.</td></tr>
                   ) : logs.map(l => (
                     <tr key={l.id} className={`hover:bg-white/[0.02] transition-colors group ${l.isLedgerEntry ? 'bg-indigo-500/[0.02]' : ''}`}>
                        <td className="p-8">
                           <div className="flex flex-col gap-1">
                              <p className="text-[10px] text-slate-300 font-black uppercase tracking-widest">{l.action}</p>
                              <p className="text-[9px] font-mono text-slate-500">{new Date(l.timestamp).toLocaleString()}</p>
                           </div>
                        </td>
                        <td className="p-8">
                           <div>
                              <p className="text-white font-bold text-xs truncate max-w-[150px]">{l.ledgerData?.username || 'SYSTEM_NODE'}</p>
                              <p className="text-indigo-400 font-mono text-[9px] uppercase truncate max-w-[150px]">{l.userId}</p>
                           </div>
                        </td>
                        <td className="p-8">
                           {l.isLedgerEntry ? (
                              <div>
                                 <p className="text-emerald-400 font-black text-xs">${l.ledgerData?.amount} {l.ledgerData?.currency}</p>
                                 <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">
                                    {l.ledgerData?.payment_method === 'card' ? `${l.ledgerData.card_type} •••• ${l.ledgerData.last4}` : l.ledgerData?.payment_method}
                                 </p>
                              </div>
                           ) : (
                              <p className="text-slate-500 text-[10px] italic">No fiscal data</p>
                           )}
                        </td>
                        <td className="p-8">
                           {l.isLedgerEntry ? (
                              <div className="flex items-center gap-2">
                                 <span className="text-[9px] font-black text-slate-500 uppercase">{l.ledgerData?.plan_before}</span>
                                 <i className="fas fa-arrow-right text-[7px] text-indigo-500 opacity-40"></i>
                                 <span className="text-[9px] font-black text-indigo-400 uppercase">{l.ledgerData?.plan_after}</span>
                              </div>
                           ) : (
                              <span className="text-[9px] font-black text-slate-700 uppercase">INTERNAL_PROTOCOL</span>
                           )}
                        </td>
                        <td className="p-8 text-right">
                           <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${
                              l.ledgerData?.status === 'success' || l.action === 'confirmed' || l.ledgerData?.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-700/10 text-slate-400'
                           }`}>
                              {l.ledgerData?.status === 'success' || l.ledgerData?.status === 'COMPLETED' ? 'SYNCED' : 'AUDITED'}
                           </span>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
          </motion.div>
        )}

        {activeSubTab === 'REFUNDS' && (
          <motion.div key="refunds" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <div className="flex items-center justify-between mb-2 px-4">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Decision Queue</h4>
                <p className="text-[9px] text-slate-600 font-bold uppercase">{refunds.filter(r => r.status === 'pending').length} Actionable Requests</p>
             </div>
             {refunds.length === 0 ? (
                <div className="py-32 text-center bg-slate-950/40 rounded-[56px] border-2 border-dashed border-white/5">
                   <i className="fas fa-hand-holding-dollar text-5xl text-slate-800 mb-6"></i>
                   <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-relaxed">No pending reversal requests in the buffer.</p>
                </div>
             ) : refunds.map(r => (
               <div key={r.id} className={`bg-slate-950/40 p-8 rounded-[48px] border transition-all ${r.status === 'pending' ? 'border-amber-500/20 shadow-[0_0_40px_-10px_rgba(245,158,11,0.1)]' : 'border-white/5 opacity-60'}`}>
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                     <div className="flex-1 space-y-4">
                        <div className="flex flex-wrap items-center gap-4">
                           <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center font-black text-sm uppercase shrink-0 border border-indigo-500/10">
                              {r.username?.charAt(0) || '?'}
                           </div>
                           <div>
                              <p className="text-white font-black tracking-tight">{r.username}</p>
                              <p className="text-indigo-400 font-mono text-[9px] uppercase">{r.userId}</p>
                           </div>
                           <div className="h-8 w-px bg-white/5 hidden md:block"></div>
                           <div>
                              <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Plan: {r.plan}</p>
                              <p className="text-emerald-500 font-black text-xs">${r.amount}</p>
                           </div>
                           <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase ${
                             r.status === 'approved' ? 'bg-emerald-500 text-white' : 
                             r.status === 'rejected' ? 'bg-rose-500 text-white' : 
                             'bg-amber-500 text-black animate-pulse'
                           }`}>
                              {r.refund_status || r.status.toUpperCase()}
                           </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                           <div className="space-y-2">
                              <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Reason Code: {r.reason_code || 'LEGACY'}</p>
                              <p className="text-slate-200 font-bold text-sm leading-relaxed">{r.reason_label || r.reason}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">User Message (Feedback)</p>
                              <div className="bg-black/20 p-4 rounded-2xl border border-white/5 min-h-[60px]">
                                 <p className="text-slate-400 text-xs italic leading-relaxed">
                                    "{r.feedback_text || r.feedback || "No additional message provided"}"
                                 </p>
                              </div>
                           </div>
                        </div>

                        <div className="flex flex-wrap gap-6 text-[9px] font-black uppercase tracking-widest text-slate-600 border-t border-white/5 pt-4">
                           <span>Request: {new Date(r.refund_requested_at || r.requestedAt).toLocaleString()}</span>
                           {r.resolvedAt && (
                             <>
                               <span>Decision: {new Date(r.refund_decision_at || r.resolvedAt).toLocaleString()}</span>
                               <span>By Node: {r.refund_decision_by || 'LEGACY'}</span>
                             </>
                           )}
                           {r.original_transaction_id && <span className="font-mono">TX: {r.original_transaction_id}</span>}
                        </div>

                        {r.status === 'rejected' && r.refund_rejection_reason && (
                          <div className="p-3 bg-rose-500/5 border border-rose-500/20 rounded-xl">
                             <p className="text-[8px] font-black text-rose-500 uppercase tracking-widest mb-1">Rejection context transmitted:</p>
                             <p className="text-xs text-rose-400 font-medium italic">"{r.refund_rejection_reason}"</p>
                          </div>
                        )}
                     </div>

                     {r.status === 'pending' && (
                       <div className="flex flex-col gap-3 w-full lg:w-48">
                          <button 
                             onClick={() => handleApproveRefund(r.id)} 
                             className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-500/20 hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                          >
                             <i className="fas fa-shield-check"></i> Approve
                          </button>
                          <button 
                             onClick={() => handleRejectRefund(r.id)} 
                             className="w-full py-3 bg-white/5 text-slate-400 border border-white/5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 transition-all active:scale-95"
                          >
                             Reject Reversal
                          </button>
                       </div>
                     )}
                  </div>
               </div>
             ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const FinanceCard = ({ label, value, icon, color }: any) => (
  <div className="bg-slate-950/40 p-8 rounded-[40px] border border-white/5 shadow-xl backdrop-blur-md group hover:border-indigo-500/30 transition-all">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
      color === 'indigo' ? 'bg-indigo-500/10 text-indigo-500' :
      color === 'emerald' ? 'bg-emerald-500/10 text-emerald-500' :
      color === 'rose' ? 'bg-rose-500/10 text-rose-500' :
      'bg-amber-500/10 text-amber-500'
    }`}>
      <i className={`fas ${icon} text-lg`}></i>
    </div>
    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{label}</p>
    <p className="text-4xl font-black text-white tracking-tighter">{value}</p>
  </div>
);

export default AdminPaymentManager;