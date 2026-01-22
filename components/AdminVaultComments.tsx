import React, { useState, useEffect, useMemo } from 'react';
import { VaultComment } from '../types';
import { apiService } from '../services/apiService';
import { motion, AnimatePresence } from 'framer-motion';

const AdminVaultComments: React.FC = () => {
  const [comments, setComments] = useState<VaultComment[]>([]);
  const [filterSearch, setFilterSearch] = useState('');
  const [filterEx, setFilterEx] = useState('ALL');

  const fetchData = () => {
    apiService.getAllCommentsAdmin().then(setComments);
  };

  useEffect(() => { fetchData(); }, []);

  const exercises = useMemo(() => {
    const ids = Array.from(new Set(comments.map(c => c.exerciseId)));
    return ids;
  }, [comments]);

  const filtered = useMemo(() => {
    return comments.filter(c => {
      const matchSearch = c.content.toLowerCase().includes(filterSearch.toLowerCase()) || c.username.toLowerCase().includes(filterSearch.toLowerCase());
      const matchEx = filterEx === 'ALL' || c.exerciseId === filterEx;
      return matchSearch && matchEx;
    });
  }, [comments, filterSearch, filterEx]);

  const handleToggleHide = async (id: string, currentStatus: boolean) => {
    await apiService.moderateComment(id, !currentStatus);
    fetchData();
  };

  const handlePurge = async (id: string) => {
    if (!confirm("Permanently purge this signal from the vault?")) return;
    await apiService.deleteComment(id, 'ADMIN', true);
    fetchData();
  };

  return (
    <div className="space-y-8 pb-24 page-transition">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <div className="relative">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-600"></i>
            <input 
              type="text" placeholder="Scan transmissions..."
              className="w-full bg-slate-900 border border-white/5 p-4 pl-14 rounded-2xl text-white font-bold outline-none"
              value={filterSearch} onChange={e => setFilterSearch(e.target.value)}
            />
         </div>
         <select value={filterEx} onChange={e => setFilterEx(e.target.value)} className="w-full bg-slate-900 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none">
            <option value="ALL">All Patterns</option>
            {exercises.map(id => <option key={id} value={id}>{id}</option>)}
         </select>
      </div>

      <div className="space-y-4">
        {filtered.map(c => (
          <div key={c.id} className={`bg-slate-950/40 p-8 rounded-[40px] border flex gap-8 items-start transition-all ${c.isHidden ? 'border-rose-500/20 opacity-60 grayscale' : 'border-white/5'}`}>
             <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-500 flex items-center justify-center font-black text-sm shrink-0 border border-indigo-500/10 uppercase">
                {c.username.charAt(0)}
             </div>
             <div className="flex-1 space-y-2">
                <div className="flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <h4 className="text-white font-black uppercase text-xs tracking-widest">{c.username}</h4>
                      <span className="text-[9px] font-mono text-indigo-400 bg-indigo-400/5 px-2 py-1 rounded-md">{c.exerciseId}</span>
                      <span className="text-[8px] font-mono text-slate-500">{new Date(c.createdAt).toLocaleString()}</span>
                      {c.deletedAt && <span className="text-[8px] font-black text-rose-500 bg-rose-500/10 px-2 py-1 rounded-md">SOFT_DELETED</span>}
                   </div>
                   <div className="flex gap-2">
                      <button onClick={() => handleToggleHide(c.id, c.isHidden)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${c.isHidden ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}>
                        {c.isHidden ? 'Unhide' : 'Hide Signal'}
                      </button>
                      <button onClick={() => handlePurge(c.id)} className="px-4 py-2 bg-rose-500/10 text-rose-500 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all">Purge</button>
                   </div>
                </div>
                <p className="text-slate-300 font-medium leading-relaxed italic">"{c.content}"</p>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminVaultComments;