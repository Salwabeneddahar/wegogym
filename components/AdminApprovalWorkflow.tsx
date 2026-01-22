
import React, { useState, useEffect } from 'react';
import { ApprovalRequest, AdminSession } from '../types';
import { approvalService } from '../services/approvalService';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminApprovalWorkflowProps {
  admin: AdminSession;
}

const AdminApprovalWorkflow: React.FC<AdminApprovalWorkflowProps> = ({ admin }) => {
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [filter, setFilter] = useState<'PENDING' | 'HISTORY'>('PENDING');

  useEffect(() => {
    setRequests(approvalService.getRequests());
  }, []);

  const handleProcess = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    const reason = status === 'REJECTED' ? prompt("Protocol Rejection Reason:") : undefined;
    if (status === 'REJECTED' && !reason) return;

    try {
      await approvalService.processRequest(id, admin, status, reason || undefined);
      setRequests(approvalService.getRequests());
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filtered = requests.filter(r => filter === 'PENDING' ? r.status === 'PENDING' : r.status !== 'PENDING');

  return (
    <div className="space-y-8 page-transition pb-20">
      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5 w-fit">
        {['PENDING', 'HISTORY'].map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab as any)}
            className={`px-8 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${filter === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {tab === 'PENDING' ? 'Awaiting Signature' : 'Mutation History'}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-32 text-center opacity-30 border-2 border-dashed border-white/5 rounded-[60px]">
               <i className="fas fa-file-signature text-6xl mb-6"></i>
               <p className="font-black uppercase tracking-[0.5em] text-xs">Approval Buffer Clear</p>
            </motion.div>
          ) : filtered.map(req => (
            <motion.div 
              key={req.id} 
              layout 
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-950/40 p-8 rounded-[48px] border border-white/5 group hover:border-indigo-500/20 transition-all shadow-xl"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-[8px] font-black tracking-widest uppercase border border-indigo-500/20">{req.actionType}</span>
                    <span className="text-[10px] font-mono text-slate-500">{req.id}</span>
                  </div>
                  <h4 className="text-xl font-black text-white tracking-tight uppercase mb-2">Target Node: {req.targetId}</h4>
                  <p className="text-slate-500 text-xs font-medium">Initiated by <span className="text-slate-300 font-bold">{req.requesterEmail}</span> • {new Date(req.createdAt).toLocaleString()}</p>
                </div>

                <div className="flex gap-4">
                  {req.status === 'PENDING' ? (
                    <>
                      <button 
                        onClick={() => handleProcess(req.id, 'REJECTED')}
                        className="px-8 py-3 bg-white/5 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 border border-white/5 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all"
                      >
                        Reject Mutation
                      </button>
                      <button 
                        onClick={() => handleProcess(req.id, 'APPROVED')}
                        className="px-10 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-500/30 hover:bg-indigo-700 active:scale-95 transition-all"
                      >
                        Sign & Execute
                      </button>
                    </>
                  ) : (
                    <div className="text-right">
                       <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${req.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                         Protocol {req.status}
                       </span>
                       <p className="text-[9px] text-slate-600 mt-2 uppercase font-bold">Processed by node {req.reviewerId?.slice(0,8)}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Request Payload Interrogation */}
              <div className="mt-8 pt-8 border-t border-white/5">
                 <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4">Payload Context</p>
                 <div className="bg-black/40 p-6 rounded-3xl font-mono text-[11px] text-indigo-300/80 border border-white/5 overflow-x-auto">
                    {JSON.stringify(req.payload, null, 2)}
                 </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      
      <p className="text-center text-[9px] font-black text-slate-700 uppercase tracking-[0.5em] pt-10">
        Multi-Signature Calibration Required for Tier-1 Assets
      </p>
    </div>
  );
};

export default AdminApprovalWorkflow;
