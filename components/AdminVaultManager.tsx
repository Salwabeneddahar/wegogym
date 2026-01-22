// AdminVaultManager: admin-facing CRUD UI for movements. Fetches from /api/exercises, saves via apiService,
// uploads media to /media/vault, and re-fetches after mutations. Shows errors/loading to avoid silent failure.
import React, { useState, useEffect, useRef } from 'react';
import { VaultExercise, MediaType, InstructionStep, MediaAsset } from '../types';
import { apiService } from '../services/apiService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

const AdminVaultManager: React.FC = () => {
  const { t } = useTranslation();
  const [exercises, setExercises] = useState<VaultExercise[]>([]);
  const [selectedEx, setSelectedEx] = useState<VaultExercise | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
   const [isLoading, setIsLoading] = useState(true);
   const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchVault = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiService.getVaultExercises();
      setExercises(data);
    } catch (e) {
      console.error('Failed to load vault', e);
      setError('Failed to load movements. Please try again.');
    const [isLoading, setIsLoading] = useState(true); // loading state for fetching data
    const [error, setError] = useState<string | null>(null); // error state for handling fetch errors
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVault();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEx) return;
    setIsSaving(true);
    try {
      await apiService.saveVaultExercise(selectedEx);
      setIsEditing(false);
    // Load movements from backend; shows error banner if request fails.
      setSelectedEx(null);
      await fetchVault();
      setError(null);
    } finally {
    // Submit create/update to backend then refresh list; validates required image via disabled state.
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to purge this kinematic pattern?")) return;
    try {
      await apiService.deleteVaultExercise(id);
      await fetchVault();
    } catch (e) {
      console.error('Delete failed', e);
      setError('Delete failed. Please retry.');
    }
  };

    // Delete a movement with confirmation; refresh after success.
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedEx) return;

    setIsUploading(true);
    try {
      const result = await apiService.uploadVaultMedia(file);
      const newAsset: MediaAsset = {
        id: `media-${Date.now()}`,
        type: result.type,
        url: result.url,
    // Upload media to /media/vault; updates mediaAssets and sets primary asset.
        order: (selectedEx.mediaAssets?.length || 0) + 1,
        createdAt: new Date().toISOString()
      };

      const updatedAssets = [...(selectedEx.mediaAssets || []), newAsset];
      
      setSelectedEx({
        ...selectedEx,
        mediaAssets: updatedAssets,
        // Sync legacy fields with first asset
        imageUrl: updatedAssets[0].url,
        primaryMediaUrl: updatedAssets[0].url,
        mediaType: updatedAssets[0].type
      });
    } catch (err) {
      console.error('Upload failed', err);
      setError('Media upload failed. Please retry.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeMediaAsset = (id: string) => {
    if (!selectedEx) return;
    const filtered = (selectedEx.mediaAssets || []).filter(a => a.id !== id);
    const reordered = filtered.map((a, i) => ({ ...a, order: i + 1 }));
    setSelectedEx({ ...selectedEx, mediaAssets: reordered });
  };

  const setPrimaryAsset = (id: string) => {
    if (!selectedEx) return;
    const assets = [...(selectedEx.mediaAssets || [])];
    const idx = assets.findIndex(a => a.id === id);
    if (idx === -1) return;
    
    const [item] = assets.splice(idx, 1);
    assets.unshift(item);
    
    const reordered = assets.map((a, i) => ({ ...a, order: i + 1 }));
    setSelectedEx({ ...selectedEx, mediaAssets: reordered });
  };

  // Initialize a new exercise template for the modal.
  const createBlank = () => {
    const blank: VaultExercise = {
      id: `EX-${Date.now()}`,
      title: '',
      labelKey: '',
      category: 'chest',
      difficulty: 'beginner',
      equipmentKey: 'vault.equipment.bodyweight',
      metValue: 3.0,
      instructions: [{ id: `step-${Date.now()}`, order: 1, text: '' }],
      targetMuscles: [],
      commonMistakes: [],
      imageUrl: '',
      mediaType: 'IMAGE',
      isPublic: true,
      likeCount: 0,
      mediaAssets: []
    };
    setSelectedEx(blank);
    setIsEditing(true);
  };

  // Prefer explicit title, then translation labelKey, else fallback to formatted id.
  const resolveText = (ex: VaultExercise) => {
    if (ex.title) return ex.title;
    if (ex.labelKey) {
      const trans = t(ex.labelKey);
      if (trans !== ex.labelKey) return trans;
    }
    return ex.id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Map category id to translated label, fallback to title-cased id.
  const resolveCategory = (cat: string) => {
    const key = `vault.categories.${cat}`;
    const trans = t(key);
    return trans !== key ? trans : cat.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const addInstructionStep = () => {
    if (!selectedEx) return;
    const newStep: InstructionStep = {
      id: `step-${Date.now()}`,
      order: selectedEx.instructions.length + 1,
      text: ''
    };
    setSelectedEx({
      ...selectedEx,
      instructions: [...selectedEx.instructions, newStep]
    });
  };

  const updateInstructionStep = (id: string, text: string) => {
    if (!selectedEx) return;
    const updated = selectedEx.instructions.map(s => s.id === id ? { ...s, text } : s);
    setSelectedEx({ ...selectedEx, instructions: updated });
  };

  const deleteInstructionStep = (id: string) => {
    if (!selectedEx) return;
    if (selectedEx.instructions.length <= 1) return;
    const updated = selectedEx.instructions
      .filter(s => s.id !== id)
      .map((s, i) => ({ ...s, order: i + 1 }));
    setSelectedEx({ ...selectedEx, instructions: updated });
  };

  const moveInstructionStep = (id: string, direction: 'UP' | 'DOWN') => {
    if (!selectedEx) return;
    const steps = [...selectedEx.instructions];
    const index = steps.findIndex(s => s.id === id);
    if (index === -1) return;
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= steps.length) return;
    [steps[index], steps[targetIndex]] = [steps[targetIndex], steps[index]];
    const finalSteps = steps.map((s, i) => ({ ...s, order: i + 1 }));
    setSelectedEx({ ...selectedEx, instructions: finalSteps });
  };

  return (
    <div className="space-y-8 pb-20 page-transition">
      <div className="flex justify-between items-center">
         <h2 className="text-2xl font-black text-white uppercase tracking-widest">Movement Registry</h2>
         <button onClick={createBlank} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl hover:bg-indigo-700 transition-all flex items-center gap-3">
            <i className="fas fa-plus"></i> Initialize New Pattern
         </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 text-rose-200 border border-rose-500/30 rounded-2xl px-4 py-3 text-sm font-semibold">
         {error}
        </div>
      )}

      <div className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 backdrop-blur-md shadow-2xl">
        <table className="w-full text-left border-collapse">
            <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
               <tr>
                  <th className="p-8">Pattern Identity</th>
                  <th className="p-8">Domain</th>
                  <th className="p-8">Assets</th>
                  <th className="p-8 text-center"><i className="fas fa-heart text-rose-500"></i> Likes</th>
                  <th className="p-8 text-right">Action</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
               {isLoading && (
                 <tr><td className="p-8 text-slate-500" colSpan={5}>Loading movements...</td></tr>
               )}
               {!isLoading && exercises.length === 0 && (
                 <tr><td className="p-8 text-slate-500" colSpan={5}>No movements found.</td></tr>
               )}
               {!isLoading && exercises.map(ex => (
                 <tr key={ex.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="p-8">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-slate-900 border border-white/10 overflow-hidden shrink-0">
                             <img src={ex.imageUrl || ex.primaryMediaUrl} className="w-full h-full object-cover opacity-60" alt="" />
                          </div>
                          <div className="truncate">
                            <p className="text-white font-bold truncate max-w-[200px]">{resolveText(ex)}</p>
                            <p className="text-slate-500 text-[10px] font-mono truncate max-w-[200px]">{ex.id}</p>
                          </div>
                       </div>
                    </td>
                    <td className="p-8"><span className="text-[10px] font-black text-indigo-400 uppercase">{resolveCategory(ex.category)}</span></td>
                    <td className="p-8">
                       <span className="text-[10px] font-bold text-slate-500">{ex.mediaAssets?.length || 1} Media</span>
                    </td>
                    <td className="p-8 text-center">
                       <span className="text-xs font-black text-white bg-white/5 px-3 py-1 rounded-full">{ex.likeCount || 0}</span>
                    </td>
                    <td className="p-8 text-right space-x-2">
                       <button onClick={() => { setSelectedEx(ex); setIsEditing(true); }} className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all"><i className="fas fa-pen-to-square"></i></button>
                       <button onClick={() => handleDelete(ex.id)} className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 hover:text-rose-500 transition-all"><i className="fas fa-trash"></i></button>
                    </td>
                 </tr>
               ))}
            </tbody>
         </table>
      </div>

      <AnimatePresence>
        {isEditing && selectedEx && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 md:p-8">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl" onClick={() => setIsEditing(false)} />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-slate-900 w-full max-w-6xl rounded-[48px] border border-white/5 shadow-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
               <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden">
                  <div className="p-10 border-b border-white/5 flex justify-between items-center bg-slate-900/50">
                    <div>
                      <h3 className="text-3xl font-black text-white uppercase tracking-tighter">Calibration Interface</h3>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mt-1">Node: {selectedEx.id}</p>
                    </div>
                    <div className="flex gap-4">
                       <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-3 bg-white/5 text-slate-500 rounded-xl font-black uppercase text-[10px] tracking-widest hover:text-white transition-all">Abort</button>
                       <button type="submit" disabled={isSaving || isUploading || (!selectedEx.imageUrl && !selectedEx.mediaAssets?.length)} className="px-10 py-3 bg-indigo-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-500/20 disabled:opacity-50 hover:bg-indigo-700 transition-all flex items-center gap-2">
                          {isSaving ? <i className="fas fa-atom fa-spin"></i> : <i className="fas fa-check"></i>}
                          Commit Protocol
                       </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-10 space-y-12 no-scrollbar">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                      <div className="space-y-10">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Friendly Name (Title)</label>
                          <input type="text" value={selectedEx.title || ''} onChange={e => setSelectedEx({...selectedEx, title: e.target.value})} placeholder="e.g. Incline Bench Press" className="w-full bg-slate-950 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none focus:border-indigo-500" />
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Domain</label>
                              <select value={selectedEx.category} onChange={e => setSelectedEx({...selectedEx, category: e.target.value})} className="w-full bg-slate-950 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none">
                                <option value="chest">Chest</option>
                                <option value="back">Back</option>
                                <option value="legs">Legs</option>
                                <option value="arms">Arms</option>
                                <option value="shoulders">Shoulders</option>
                                <option value="core">Core</option>
                                <option value="full_body">Full Body</option>
                                <option value="cardio">Cardio</option>
                              </select>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Complexity</label>
                              <select value={selectedEx.difficulty} onChange={e => setSelectedEx({...selectedEx, difficulty: e.target.value as any})} className="w-full bg-slate-950 border border-white/5 p-4 rounded-2xl text-white font-bold outline-none">
                                <option value="beginner">Beginner</option>
                                <option value="intermediate">Intermediate</option>
                                <option value="advanced">Advanced</option>
                              </select>
                           </div>
                        </div>

                        {/* PART 1: Media Gallery UI */}
                        <div className="space-y-4">
                           <div className="flex justify-between items-center ml-1">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Kinetic Assets Payload</label>
                              <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">+ Add Media</button>
                           </div>
                           
                           <div className="grid grid-cols-2 gap-4">
                              <AnimatePresence initial={false}>
                                 {(selectedEx.mediaAssets || []).map((asset, idx) => (
                                    <motion.div 
                                       key={asset.id}
                                       initial={{ opacity: 0, scale: 0.9 }}
                                       animate={{ opacity: 1, scale: 1 }}
                                       exit={{ opacity: 0, scale: 0.9 }}
                                       className={`relative aspect-video rounded-[24px] overflow-hidden border-2 transition-all ${idx === 0 ? 'border-indigo-500 shadow-lg' : 'border-white/5 opacity-80'}`}
                                    >
                                       {asset.type === 'VIDEO' ? (
                                          <video src={asset.url} className="w-full h-full object-cover" muted />
                                       ) : (
                                          <img src={asset.url} className="w-full h-full object-cover" alt="" />
                                       )}
                                       <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                                       <div className="absolute top-2 right-2 flex gap-1">
                                          {idx > 0 && (
                                             <button type="button" onClick={() => setPrimaryAsset(asset.id)} className="w-6 h-6 rounded-lg bg-black/40 text-white text-[8px] flex items-center justify-center hover:bg-indigo-600" title="Set as Primary">
                                                <i className="fas fa-star"></i>
                                             </button>
                                          )}
                                          <button type="button" onClick={() => removeMediaAsset(asset.id)} className="w-6 h-6 rounded-lg bg-black/40 text-rose-400 text-[8px] flex items-center justify-center hover:bg-rose-600 hover:text-white">
                                             <i className="fas fa-trash"></i>
                                          </button>
                                       </div>
                                       {idx === 0 && <span className="absolute bottom-2 left-3 text-[8px] font-black text-indigo-400 uppercase tracking-widest bg-slate-900/80 px-2 py-1 rounded-md">Primary Asset</span>}
                                    </motion.div>
                                 ))}
                              </AnimatePresence>
                              
                              <button 
                                 type="button"
                                 onClick={() => fileInputRef.current?.click()}
                                 className="aspect-video bg-slate-950 border-2 border-dashed border-white/10 rounded-[24px] flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500/50 transition-all text-slate-500 hover:text-indigo-400"
                              >
                                 {isUploading ? <i className="fas fa-atom fa-spin text-2xl"></i> : (
                                    <>
                                       <i className="fas fa-cloud-arrow-up text-xl mb-2"></i>
                                       <p className="text-[8px] font-black uppercase">Add Media</p>
                                    </>
                                 )}
                              </button>
                              <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileUpload} />
                           </div>
                        </div>
                      </div>

                      <div className="flex flex-col space-y-4">
                        <div className="flex justify-between items-end mb-2 px-1">
                           <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Sequence Protocols (Instructions)</label>
                           <button type="button" onClick={addInstructionStep} className="text-[9px] font-black text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-widest">+ New Step</button>
                        </div>
                        <div className="flex-1 space-y-3 max-h-[550px] overflow-y-auto pr-3 no-scrollbar">
                           <AnimatePresence initial={false}>
                              {selectedEx.instructions.map((step, idx) => (
                                <motion.div key={step.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="flex gap-4 items-start group">
                                  <div className="w-8 h-12 bg-white/5 rounded-xl flex items-center justify-center font-black text-[10px] text-slate-500 shrink-0 border border-white/5">{idx + 1}</div>
                                  <div className="flex-1 relative">
                                    <textarea value={step.text} required onChange={e => updateInstructionStep(step.id, e.target.value)} placeholder="Detailed kinetic instruction..." className="w-full bg-slate-950 border border-white/5 p-4 rounded-2xl text-white font-medium text-xs outline-none focus:border-indigo-500/50 min-h-[48px] resize-none" />
                                  </div>
                                  <div className="flex flex-col gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button type="button" disabled={idx === 0} onClick={() => moveInstructionStep(step.id, 'UP')} className="w-6 h-6 rounded-lg bg-white/5 text-[8px] text-slate-500 hover:text-white hover:bg-indigo-600/40 disabled:opacity-10"><i className="fas fa-chevron-up"></i></button>
                                    <button type="button" disabled={idx === selectedEx.instructions.length - 1} onClick={() => moveInstructionStep(step.id, 'DOWN')} className="w-6 h-6 rounded-lg bg-white/5 text-[8px] text-slate-500 hover:text-white hover:bg-indigo-600/40 disabled:opacity-10"><i className="fas fa-chevron-down"></i></button>
                                    <button type="button" onClick={() => deleteInstructionStep(step.id)} className="w-6 h-6 rounded-lg bg-rose-500/10 text-[8px] text-rose-500 hover:bg-rose-500 hover:text-white"><i className="fas fa-times"></i></button>
                                  </div>
                                </motion.div>
                              ))}
                           </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminVaultManager;