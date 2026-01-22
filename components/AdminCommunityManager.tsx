import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { CommunityPost, VaultComment, Report, AdminSession, PostCategory, UserRole } from '../types';
import { communityService } from '../services/communityService';
import { communityModerationService } from '../services/communityModerationService';
import { accessControlService } from '../services/accessControlService';
import { reportService } from '../services/reportService';
import { broadcaster } from '../services/broadcasterService';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminCommunityManagerProps {
  admin: AdminSession;
}

const AdminCommunityManager: React.FC<AdminCommunityManagerProps> = ({ admin }) => {
  const [activeTab, setActiveTab] = useState<'POSTS' | 'COMMENTS' | 'REPORTS' | 'SETTINGS'>('POSTS');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [comments, setComments] = useState<VaultComment[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'REPORTED' | 'HIDDEN' | 'DELETED'>('ALL');
  const [error, setError] = useState<string | null>(null);

  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      console.log('[AdminCommunityManager] Fetching data...');
      // Fetch fresh data from API/fallback via communityService
      try {
        await communityService.getPublicFeed();
      } catch (e) {
        console.warn('[AdminCommunityManager] Failed to refresh feed from API', e);
      }
      
      try {
        // Then get posts from moderation service (which merges with metadata)
        const p = communityModerationService.getPosts();
        console.log('[AdminCommunityManager] Posts:', p);
        setPosts(p);
        const r = reportService.getReports();
        console.log('[AdminCommunityManager] Reports:', r);
        setReports(r);
        const c = await communityModerationService.getComments();
        console.log('[AdminCommunityManager] Comments:', c);
        setComments(c || []);
      } catch (e) {
        console.error('[AdminCommunityManager] Error fetching data:', e);
        setError(`Error: ${e instanceof Error ? e.message : String(e)}`);
        setPosts([]);
        setComments([]);
        setReports([]);
      }
    } catch (e) {
      console.error('[AdminCommunityManager] Critical error:', e);
      setError(`Critical error: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  const filteredPosts = useMemo(() => {
    return posts.filter(p => {
      const matchSearch = p.content.toLowerCase().includes(search.toLowerCase()) || p.username.toLowerCase().includes(search.toLowerCase());
      if (filter === 'REPORTED') return matchSearch && (p.reportCount || 0) > 0;
      if (filter === 'HIDDEN') return matchSearch && p.isHidden;
      if (filter === 'DELETED') return matchSearch && p.isDeleted;
      return matchSearch;
    });
  }, [posts, search, filter]);

  const filteredComments = useMemo(() => {
    return comments.filter(c => {
      const haystack = `${c.content} ${c.username}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
  }, [comments, search]);

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const haystack = `${r.id} ${r.reasonLabelSnapshot || r.reasonCode} ${r.evidenceSnapshot?.content || ''} ${r.targetId}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
  }, [reports, search]);

  useEffect(() => { 
    fetchData(); 

    // BROADCASTER: Global Listener
    const unsubs = [
      broadcaster.subscribe('POST_CHANGE', fetchData),
      broadcaster.subscribe('COMMENT_CHANGE', fetchData),
      broadcaster.subscribe('MODERATION_CHANGE', fetchData),
      broadcaster.subscribe('REPORT_CHANGE', fetchData)
    ];

    return () => unsubs.forEach(u => u());
  }, [fetchData]);

  const handleUpdatePost = async (id: string, updates: Partial<CommunityPost>) => {
    if (!accessControlService.hasPermission('delete_posts')) {
      alert("Authority Breach: You do not have permission to moderate content.");
      return;
    }
    await communityModerationService.updatePost(id, admin, updates);
    // broadcaster handles fetch
    setIsEditing(false);
    setSelectedPost(null);
  };

  const handleApplySanction = async (userId: string, sanction: any, reason: string) => {
    try {
      await communityModerationService.sanctionUser(userId, admin, sanction, reason);
      alert("Sanction protocol executed.");
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleResolveReport = async (reportId: string, resolution: 'RESOLVED' | 'REJECTED') => {
    try {
      await communityModerationService.resolveReport(reportId, admin, resolution, `Actioned in admin console (${resolution})`);
      fetchData();
    } catch (e) {
      alert('Failed to update report status');
    }
  };

  return (
    <div className="space-y-8 pb-24 page-transition">
      {error && (
        <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-[32px] text-rose-400 text-sm font-bold">
          ⚠️ {error}
        </div>
      )}
      {/* Module Navigation */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
         <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-[24px] border border-white/5">
            {['POSTS', 'COMMENTS', 'REPORTS', 'SETTINGS'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-8 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
         </div>
         
         <div className="flex items-center gap-4">
            <div className="relative group w-64">
               <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-600"></i>
               <input 
                 type="text" placeholder="Scan content..."
                 className="w-full bg-slate-900 border border-white/5 p-3 pl-12 rounded-2xl text-white font-bold text-xs outline-none focus:border-indigo-500/50"
                 value={search} onChange={e => setSearch(e.target.value)}
               />
            </div>
            <select 
               className="bg-slate-900 border border-white/5 p-3 rounded-2xl text-white font-black text-[9px] uppercase tracking-widest outline-none"
               value={filter} onChange={e => setFilter(e.target.value as any)}
            >
               <option value="ALL">All Contexts</option>
               <option value="REPORTED">Reported Nodes</option>
               <option value="HIDDEN">Obscured Nodes</option>
               <option value="DELETED">Purged Nodes</option>
            </select>
         </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'POSTS' && (
          <motion.div key="posts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 backdrop-blur-md shadow-2xl">
             <table className="w-full text-left border-collapse">
                <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                   <tr>
                      <th className="p-8">Origin Node</th>
                      <th className="p-8">Payload Summary</th>
                      <th className="p-8">Engagement</th>
                      <th className="p-8">Status</th>
                      <th className="p-8 text-right">Actions</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                   {filteredPosts.length === 0 ? (
                     <tr><td colSpan={5} className="p-24 text-center text-slate-600 italic font-black uppercase tracking-widest">Collective feed is clear.</td></tr>
                   ) : filteredPosts.map(p => (
                     <tr key={p.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="p-8">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center font-black text-xs uppercase">{(p.username || 'U').charAt(0)}</div>
                              <div>
                                 <p className="text-white font-bold text-sm tracking-tight">{p.username || 'Unknown'}</p>
                                 <p className="text-slate-500 font-mono text-[9px] uppercase">{(p.createdBy || 'unknown').slice(0,8)}</p>
                              </div>
                           </div>
                        </td>
                        <td className="p-8">
                           <p className="text-slate-300 text-xs font-medium leading-relaxed max-w-sm line-clamp-2">"{p.content}"</p>
                           <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mt-2 block">{p.category} • {new Date(p.createdAt).toLocaleDateString()}</span>
                        </td>
                        <td className="p-8">
                           <div className="flex gap-4">
                              <div className="text-center">
                                 <p className="text-white font-black text-xs">{p.likeCount || 0}</p>
                                 <p className="text-[8px] font-bold text-slate-600 uppercase">Likes</p>
                              </div>
                              {p.reportCount! > 0 && (
                                <div className="text-center">
                                   <p className="text-rose-500 font-black text-xs">{p.reportCount}</p>
                                   <p className="text-[8px] font-bold text-slate-600 uppercase">Reports</p>
                                </div>
                              )}
                           </div>
                        </td>
                        <td className="p-8">
                           <div className="flex flex-col gap-1">
                              {p.isDeleted ? (
                                <span className="px-3 py-1 bg-rose-500/10 text-rose-500 rounded-lg text-[8px] font-black uppercase w-fit">Deleted</span>
                              ) : p.isHidden ? (
                                <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-lg text-[8px] font-black uppercase w-fit">Hidden</span>
                              ) : (
                                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-lg text-[8px] font-black uppercase w-fit">Visible</span>
                              )}
                              {p.isPinned && <span className="text-[7px] font-black text-indigo-400 uppercase">Pinned Protocol</span>}
                           </div>
                        </td>
                        <td className="p-8 text-right space-x-2">
                           <button onClick={() => setSelectedPost(p)} className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all"><i className="fas fa-eye"></i></button>
                           <button onClick={() => handleUpdatePost(p.id, { isHidden: !p.isHidden })} className={`w-10 h-10 rounded-xl transition-all ${p.isHidden ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400 hover:text-indigo-400'}`}><i className={`fas ${p.isHidden ? 'fa-eye' : 'fa-eye-slash'}`}></i></button>
                           <button 
                             onClick={() => confirm("Soft-delete this payload?") && handleUpdatePost(p.id, { isDeleted: true })}
                             disabled={p.isDeleted}
                             className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 hover:text-rose-500 transition-all disabled:opacity-20"
                           >
                             <i className="fas fa-trash"></i>
                           </button>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
          </motion.div>
        )}

        {activeTab === 'COMMENTS' && (
           <motion.div key="comments" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {filteredComments.length === 0 ? (
                <div className="p-10 text-center text-slate-600 bg-slate-950/40 border border-white/5 rounded-[32px] uppercase text-[10px] font-black tracking-[0.3em]">No comments match the current filters.</div>
              ) : filteredComments.map(c => (
                <div key={c.id} className={`bg-slate-950/40 p-8 rounded-[40px] border flex gap-8 items-start transition-all ${c.isHidden ? 'border-rose-500/10 opacity-60' : 'border-white/5'}`}>
                   <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center font-black text-sm uppercase shrink-0">{(c.username || 'U').charAt(0)}</div>
                   <div className="flex-1 space-y-2">
                      <div className="flex justify-between items-center">
                         <div className="flex items-center gap-4">
                            <h4 className="text-white font-black uppercase text-xs tracking-widest">{c.username || 'Unknown'}</h4>
                            <span className="text-[9px] font-mono text-slate-600">Post: {c.exerciseId}</span>
                            <span className="text-[8px] font-mono text-slate-700">{new Date(c.createdAt).toLocaleString()}</span>
                            {c.reportCount! > 0 && <span className="px-2 py-0.5 bg-rose-500 text-white rounded text-[7px] font-black">{c.reportCount} Reports</span>}
                         </div>
                         <div className="flex gap-2">
                            <button 
                              onClick={() => communityModerationService.updateComment(c.id, admin, { isHidden: !c.isHidden }).then(fetchData)}
                              className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${c.isHidden ? 'bg-emerald-600 text-white shadow-lg' : 'bg-white/5 text-slate-500 hover:text-white'}`}
                            >
                               {c.isHidden ? 'Restore' : 'Hide Signal'}
                            </button>
                            <button 
                              onClick={() => confirm("Purge this interaction?") && communityModerationService.updateComment(c.id, admin, { deletedAt: new Date().toISOString() }).then(fetchData)}
                              className="px-4 py-2 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all"
                            >
                               Purge
                            </button>
                         </div>
                      </div>
                      <p className="text-slate-300 font-medium leading-relaxed italic">"{c.content}"</p>
                   </div>
                </div>
              ))}
           </motion.div>
        )}

        {activeTab === 'REPORTS' && (
          <motion.div key="reports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 backdrop-blur-md shadow-2xl">
             <table className="w-full text-left border-collapse">
                <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                   <tr>
                      <th className="p-6">Incident</th>
                      <th className="p-6">Target</th>
                      <th className="p-6">Reason</th>
                      <th className="p-6">Priority</th>
                      <th className="p-6">Status</th>
                      <th className="p-6 text-right">Actions</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                   {filteredReports.length === 0 ? (
                     <tr><td colSpan={6} className="p-16 text-center text-slate-600 uppercase text-[10px] font-black tracking-[0.3em]">No reports match the current filters.</td></tr>
                   ) : filteredReports.map(r => (
                     <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="p-6 align-top">
                          <div className="space-y-1">
                            <p className="text-white font-bold text-sm">{r.id}</p>
                            <p className="text-[9px] font-mono text-slate-600 uppercase">{new Date(r.createdAt).toLocaleString()}</p>
                          </div>
                        </td>
                        <td className="p-6 align-top">
                          <div className="space-y-1">
                            <p className="text-xs font-black uppercase tracking-widest text-indigo-300">{r.targetType}</p>
                            <p className="text-slate-300 text-sm font-medium line-clamp-2">{r.evidenceSnapshot?.content || 'No content'}</p>
                            <p className="text-[9px] font-mono text-slate-600 uppercase">Target ID: {r.targetId}</p>
                          </div>
                        </td>
                        <td className="p-6 align-top">
                          <div className="space-y-1">
                            <p className="text-white font-semibold text-sm">{r.reasonLabelSnapshot || r.reasonCode}</p>
                            {r.reasonText && <p className="text-[11px] text-slate-400">{r.reasonText}</p>}
                          </div>
                        </td>
                        <td className="p-6 align-top">
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase ${r.priority === 'URGENT' || r.priority === 'HIGH' ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>{r.priority || 'LOW'}</span>
                        </td>
                        <td className="p-6 align-top">
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase ${r.status === 'RESOLVED' ? 'bg-emerald-500/10 text-emerald-400' : r.status === 'REJECTED' ? 'bg-slate-600/20 text-slate-300' : 'bg-indigo-500/10 text-indigo-300'}`}>{r.status}</span>
                        </td>
                        <td className="p-6 align-top text-right space-x-2">
                          <button onClick={() => handleResolveReport(r.id, 'RESOLVED')} className="px-3 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 text-[9px] font-black uppercase tracking-widest hover:bg-emerald-500/20">Resolve</button>
                          <button onClick={() => handleResolveReport(r.id, 'REJECTED')} className="px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 text-[9px] font-black uppercase tracking-widest hover:bg-rose-500/20">Reject</button>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
          </motion.div>
        )}

        {activeTab === 'SETTINGS' && (
           <div className="max-w-2xl bg-slate-950/40 p-12 rounded-[56px] border border-white/5 space-y-8">
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Moderation Kernel</h3>
              <div className="space-y-4">
                 <SettingRow label="Auto-Flag Threshold" desc="Number of reports before autonomous quarantine." value="03" />
                 <SettingRow label="Toxic Signal Detection" desc="AI scans payload for harmful bio-intent." value="ACTIVE" color="text-emerald-500" />
                 <SettingRow label="Global Mute" desc="Temporarily halt all community transmissions." value="INACTIVE" />
              </div>
           </div>
        )}
      </AnimatePresence>

      {/* Post Inspection Overlay */}
      <AnimatePresence>
        {selectedPost && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl" onClick={() => setSelectedPost(null)} />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-2xl bg-slate-900 rounded-[56px] border border-white/5 shadow-2xl relative z-10 overflow-hidden flex flex-col">
               <div className="p-10 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                  <div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Payload Interrogation</h3>
                    <p className="text-indigo-400 font-mono text-[9px] uppercase tracking-widest mt-1">Node: {selectedPost.id}</p>
                  </div>
                  <button onClick={() => setSelectedPost(null)} className="w-12 h-12 rounded-full bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center"><i className="fas fa-times"></i></button>
               </div>
               
               <div className="p-10 space-y-10 overflow-y-auto no-scrollbar max-h-[70vh]">
                  <div className="flex items-start gap-8">
                     <div className="w-16 h-16 rounded-[28px] bg-indigo-600 flex items-center justify-center text-white text-xl font-black uppercase shadow-xl">{(selectedPost.username || 'U').charAt(0)}</div>
                     <div className="flex-1">
                        <div className="flex items-center justify-between mb-4">
                           <div>
                              <h4 className="text-xl font-black text-white tracking-tight">{selectedPost.username || 'Unknown'}</h4>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Protocol: {selectedPost.accountRate || 'N/A'}</p>
                           </div>
                           <span className="text-[10px] font-black text-indigo-500 uppercase bg-indigo-500/10 px-3 py-1 rounded-lg border border-indigo-500/20">{selectedPost.subscriptionType || 'Free'} Tier</span>
                        </div>
                        
                        <div className="space-y-4">
                           <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Payload Content</p>
                           {isEditing ? (
                              <textarea 
                                autoFocus
                                className="w-full bg-slate-950 border border-white/10 p-6 rounded-3xl text-white font-medium text-sm outline-none focus:border-indigo-500/50 h-32 no-scrollbar"
                                defaultValue={selectedPost.content}
                                id="edit-content-box"
                              />
                           ) : (
                              <div className="bg-black/40 p-6 rounded-3xl text-white font-medium text-sm leading-relaxed border border-white/5 italic">
                                "{selectedPost.content}"
                              </div>
                           )}
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                     <ActionCard 
                       label="Sanction Protocol" 
                       icon="fa-shield-halved" 
                       options={[
                         { l: 'Warn Node', v: 'WARN', c: 'text-amber-500' },
                         { l: 'Suspend (7D)', v: 'TEMP_BAN', c: 'text-orange-500' },
                         { l: 'Purge Identity', v: 'PERMA_BAN', c: 'text-rose-500' }
                       ]}
                       onSelect={(v) => handleApplySanction(selectedPost.createdBy, v, "Manual Admin Overide.")}
                     />
                     <ActionCard 
                       label="Node Flags" 
                       icon="fa-thumbtack"
                       options={[
                         { l: selectedPost.isPinned ? 'Unpin' : 'Pin to Top', v: 'PIN', c: 'text-indigo-400' },
                         { l: selectedPost.commentsDisabled ? 'Unlock' : 'Lock Feed', v: 'LOCK', c: 'text-amber-400' }
                       ]}
                       onSelect={(v) => {
                          if (v === 'PIN') handleUpdatePost(selectedPost.id, { isPinned: !selectedPost.isPinned });
                          if (v === 'LOCK') handleUpdatePost(selectedPost.id, { commentsDisabled: !selectedPost.commentsDisabled });
                       }}
                     />
                  </div>
               </div>

               <div className="p-10 bg-white/[0.02] border-t border-white/5 flex gap-4">
                  {isEditing ? (
                    <>
                      <button onClick={() => setIsEditing(false)} className="flex-1 py-4 bg-white/5 text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:text-white">Discard Calibration</button>
                      <button 
                        onClick={() => {
                          const val = (document.getElementById('edit-content-box') as HTMLTextAreaElement).value;
                          handleUpdatePost(selectedPost.id, { content: val });
                        }}
                        className="flex-2 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-indigo-700"
                      >
                        Commit Mutation
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => setIsEditing(true)} className="flex-1 py-4 bg-white/5 text-indigo-400 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-indigo-600 hover:text-white transition-all">Recalibrate Payload</button>
                      <button onClick={() => setSelectedPost(null)} className="flex-1 py-4 bg-slate-800 text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest">Close Link</button>
                    </>
                  )}
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ActionCard = ({ label, icon, options, onSelect }: any) => (
  <div className="bg-white/[0.02] border border-white/5 p-6 rounded-[32px] space-y-4">
     <div className="flex items-center gap-3">
        <i className={`fas ${icon} text-indigo-500 text-xs`}></i>
        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
     </div>
     <div className="space-y-2">
        {options.map((o: any) => (
          <button key={o.v} onClick={() => onSelect(o.v)} className={`w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all font-bold text-[10px] uppercase tracking-tight ${o.c}`}>
             {o.l}
          </button>
        ))}
     </div>
  </div>
);

const SettingRow = ({ label, desc, value, color = 'text-white' }: any) => (
  <div className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-3xl group hover:border-indigo-500/20 transition-all">
     <div>
        <h4 className="text-white font-bold text-sm tracking-tight">{label}</h4>
        <p className="text-xs text-slate-500 mt-1">{desc}</p>
     </div>
     <span className={`font-mono text-xs font-black ${color}`}>{value}</span>
  </div>
);

export default AdminCommunityManager;
