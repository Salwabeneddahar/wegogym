
  // Library: client-side movement browser. Intended to consume apiService.getVaultExercises; currently shows demo fallback when offline.
  import React, { useState, useEffect, useCallback, useMemo } from 'react';
  import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
  import { useTranslation } from 'react-i18next';
  import ExerciseSkeleton from './ExerciseSkeleton';
  import ExerciseMediaPreview from './ExerciseMediaPreview';
  import FilterChip from './FilterChip';
  import ViewToggle from './ViewToggle';
  import FavoriteButton from './FavoriteButton';
  import LikeBadge from './LikeBadge';
  import { CATEGORIES_IDS } from '../constants';
  import { apiService } from '../services/apiService';
  import { broadcaster } from '../services/broadcasterService';
  import { ExerciseDefinition, VaultComment, User } from '../types';

  // Error boundary wrapper
  function LibraryErrorBoundary({ children }: { children: React.ReactNode }) {
    // Simple error boundary for demo
    return <>{children}</>;
  }

  // Demo fallback exercise
  const DEMO_EXERCISES: ExerciseDefinition[] = [
    {
      id: 'demo-exercise',
      title: 'Demo Pushup',
      category: 'strength',
      imageUrl: '',
      mediaAssets: [],
      mediaType: 'IMAGE',
      instructions: [
        { id: '1', text: 'Start in a plank position.', order: 1 },
        { id: '2', text: 'Lower your body until your chest nearly touches the floor.', order: 2 },
        { id: '3', text: 'Push yourself back up.', order: 3 }
      ],
      targetMuscles: ['chest', 'triceps'],
      difficulty: 'beginner',
      equipmentKey: 'none',
      labelKey: '',
      metValue: 0,
      commonMistakes: [],
    }
  ];

  function Library({ user, onUpdateUser }: { user: User, onUpdateUser: (u: User) => void }) {
    const { t } = useTranslation();
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid'); // presentation toggle
    const [selectedCategory, setSelectedCategory] = useState<string>('all'); // filter chip state
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [exercises, setExercises] = useState<ExerciseDefinition[]>([]); // source list
    const [filteredExercises, setFilteredExercises] = useState<ExerciseDefinition[]>([]); // search/filter result
    const [selectedExercise, setSelectedExercise] = useState<ExerciseDefinition | null>(null); // modal selection
    const [activeMediaIndex, setActiveMediaIndex] = useState(0);
    const [comments, setComments] = useState<VaultComment[]>([]); // stubbed until hooked to backend
    const [newComment, setNewComment] = useState('');
    const [isPosting, setIsPosting] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState('');

    // Helpers
    const resolveCategory = (catId: string) => t(`vault.categories.${catId}`) || catId;
    const resolveText = (ex: ExerciseDefinition) => ex.title || ex.labelKey || '';

    // Fetch exercises: TODO wire to apiService.getVaultExercises; currently uses demo fallback for offline/demo mode.
    useEffect(() => {
      setIsLoading(true);
      setError(null);
      setTimeout(() => {
        let results: ExerciseDefinition[] = [];
        try {
          results = DEMO_EXERCISES;
        } catch (e) {
          setError('Failed to load exercises. Showing demo.');
          results = DEMO_EXERCISES;
        }
        setExercises(results);
        setIsLoading(false);
      }, 500);
    }, []);

    // Filter exercises
    useEffect(() => {
      let filtered = exercises;
      if (selectedCategory !== 'all') {
        filtered = filtered.filter(ex =>
          selectedCategory === 'saved'
            ? (user.favorites || []).includes(ex.id)
            : ex.category === selectedCategory
        );
      }
      if (searchQuery.trim()) {
        filtered = filtered.filter(ex =>
          resolveText(ex).toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      setFilteredExercises(filtered);
    }, [exercises, selectedCategory, searchQuery, user.favorites]);

    // Comments logic (stubbed for demo)
    useEffect(() => {
      setComments([]);
    }, [selectedExercise]);

    // Favorite toggle
    const handleToggleFavorite = (e: React.MouseEvent, exId: string) => {
      e.stopPropagation();
      const favs = user.favorites || [];
      const newFavs = favs.includes(exId)
        ? favs.filter(id => id !== exId)
        : [...favs, exId];
      onUpdateUser({ ...user, favorites: newFavs });
    };

    // Comment post/update/delete/reaction (stubs)
    const handlePostComment = () => {};
    const handleUpdateComment = (id: string) => {};
    const handleDeleteComment = (id: string) => {};
    const handleToggleReaction = (id: string, key: string) => {};

    // Container animation variants
    const containerVariants = {
      hidden: { opacity: 0 },
      show: { opacity: 1, transition: { staggerChildren: 0.05 } },
    };
    const itemVariants = {
      hidden: { opacity: 0, y: 10 },
      show: { opacity: 1, y: 0 },
    };

    return (
      <LibraryErrorBoundary>
        <div className="space-y-6 sm:space-y-10 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 md:gap-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <h2 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">{t('nav.vault')}</h2>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">Kinematic blueprints.</p>
            </motion.div>
            <ViewToggle mode={viewMode} onChange={setViewMode} />
          </div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2 sm:gap-3 overflow-x-auto pb-4 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <FilterChip label={resolveCategory('all')} isActive={selectedCategory === 'all'} onClick={() => setSelectedCategory('all')} />
            <FilterChip label={resolveCategory('saved')} icon="fa-heart" isActive={selectedCategory === 'saved'} onClick={() => setSelectedCategory('saved')} />
            {CATEGORIES_IDS.map(catId => (
              <FilterChip key={catId} label={resolveCategory(catId)} isActive={selectedCategory === catId} onClick={() => setSelectedCategory(catId)} />
            ))}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative group max-w-2xl">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 z-10"></i>
            <input 
              type="text" placeholder={t('vault.ui.search_patterns')}
              className="w-full p-4 sm:p-6 pl-12 sm:pl-16 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl sm:rounded-[32px] shadow-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-slate-900 dark:text-white font-bold text-sm sm:text-base relative z-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </motion.div>
          <LayoutGroup>
            {error && (
              <div className="mb-4 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-500 dark:text-rose-400 text-[11px] font-black rounded-2xl text-center uppercase tracking-widest shadow-sm">
                {error}
              </div>
            )}
            <motion.div layout variants={containerVariants} initial="hidden" animate="show"
              className={viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8 pb-20" : "flex flex-col gap-3 sm:gap-4 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-6 rounded-[24px] sm:rounded-[48px] border border-slate-100 dark:border-slate-800 pb-20"}
            >
              <AnimatePresence mode='popLayout'>
                {isLoading ? (
                  [...Array(6)].map((_, i) => <ExerciseSkeleton key={`skeleton-${i}`} />)
                ) : filteredExercises.length === 0 ? (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full py-20 text-center text-slate-400">
                    <i className="fas fa-radar text-4xl mb-4"></i>
                    <p className="font-black uppercase tracking-widest text-xs">No exercises found. (Offline mode: demo shown if available)</p>
                  </motion.div>
                ) : (
                  filteredExercises.map((ex) => (
                    <motion.div key={ex.id} layout variants={itemVariants} whileHover={{ scale: 1.01 }}
                      className={`bg-white dark:bg-slate-800 overflow-hidden border border-slate-100 dark:border-slate-700 shadow-sm group cursor-pointer relative ${viewMode === 'grid' ? 'rounded-[24px] sm:rounded-[40px] flex flex-col' : 'rounded-2xl sm:rounded-3xl flex items-center p-3 sm:p-4'}`}
                      onClick={() => { setSelectedExercise(ex); setActiveMediaIndex(0); }}
                    >
                      <ExerciseMediaPreview ex={ex} viewMode={viewMode} />
                      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex flex-col gap-2 items-end">
                        <FavoriteButton isFavorited={(user.favorites || []).includes(ex.id)} onClick={(e) => handleToggleFavorite(e, ex.id)} />
                        <LikeBadge exerciseId={ex.id} userId={user.id} onUpdate={() => {}} />
                      </div>
                      <div className={`p-4 sm:p-8 ${viewMode === 'list' ? 'flex-1 ml-3 sm:ml-6 flex justify-between items-center' : ''}`}>
                        <div>
                          <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                            <p className="text-indigo-600 dark:text-indigo-400 font-black text-[8px] sm:text-[10px] uppercase tracking-wider">{resolveCategory(ex.category)}</p>
                            <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-widest ${ex.difficulty === 'beginner' ? 'text-emerald-500' : ex.difficulty === 'intermediate' ? 'text-indigo-500' : 'text-rose-500'}`}>• {t(`vault.difficulty.${ex.difficulty}`)}</span>
                          </div>
                          <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mb-2 sm:mb-4 tracking-tighter leading-tight">{resolveText(ex)}</h3>
                          <div className="flex flex-wrap gap-1.5">
                            {ex.targetMuscles.slice(0, 3).map(mId => (
                              <span key={mId} className="px-2 py-0.5 bg-slate-50 dark:bg-slate-900 text-slate-400 rounded-md text-[8px] font-black uppercase tracking-widest border border-slate-100 dark:border-slate-800">{t(`vault.muscles.${mId}`)}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </motion.div>
          </LayoutGroup>

          <AnimatePresence>
            {selectedExercise && (
              <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-8">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl" onClick={() => setSelectedExercise(null)} />
                <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
                  className="bg-white dark:bg-slate-800 w-full max-w-6xl rounded-[32px] sm:rounded-[60px] shadow-2xl relative z-10 overflow-hidden flex flex-col lg:flex-row border border-white/5 max-h-[90vh]"
                >
                  {/* Media Carousel */}
                  <div className="flex-1 bg-slate-950 relative min-h-[240px] sm:min-h-[300px] lg:min-h-0 flex flex-col">
                    <div className="flex-1 relative">
                      {selectedExercise.mediaAssets?.[activeMediaIndex]?.type === 'VIDEO' || (!selectedExercise.mediaAssets?.length && selectedExercise.mediaType === 'VIDEO') ? (
                        <video src={selectedExercise.mediaAssets?.[activeMediaIndex]?.url || selectedExercise.primaryMediaUrl} className="w-full h-full object-cover" controls autoPlay loop muted />
                      ) : (
                        <img src={selectedExercise.mediaAssets?.[activeMediaIndex]?.url || selectedExercise.imageUrl} className="w-full h-full object-cover" alt="" />
                      )}
                      <button onClick={() => setSelectedExercise(null)} className="absolute top-4 left-4 sm:top-8 sm:left-8 w-10 h-10 bg-black/40 backdrop-blur-xl text-white rounded-full flex items-center justify-center hover:bg-black/60 transition-all z-20"><i className="fas fa-arrow-left text-sm"></i></button>
                    </div>
                    {selectedExercise.mediaAssets && selectedExercise.mediaAssets.length > 1 && (
                      <div className="p-4 bg-slate-900 border-t border-white/5 flex gap-3 overflow-x-auto no-scrollbar shrink-0">
                        {selectedExercise.mediaAssets.map((asset, idx) => (
                          <button key={asset.id} onClick={() => setActiveMediaIndex(idx)} className={`w-16 h-10 sm:w-24 sm:h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${idx === activeMediaIndex ? 'border-indigo-500 scale-105 shadow-lg' : 'border-transparent opacity-60'}`}>
                            <img src={asset.url} className="w-full h-full object-cover" alt="" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="w-full lg:w-[450px] xl:w-[500px] p-6 sm:p-10 overflow-y-auto space-y-8 sm:space-y-12 no-scrollbar bg-white dark:bg-slate-900 border-l border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-3 mb-3">
                          <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg text-[9px] font-black uppercase tracking-widest">{resolveCategory(selectedExercise.category)}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t(`vault.difficulty.${selectedExercise.difficulty}`)}</span>
                        </div>
                        <h3 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">{resolveText(selectedExercise)}</h3>
                      </div>
                      <LikeBadge exerciseId={selectedExercise.id} userId={user.id} onUpdate={() => {}} />
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 dark:border-slate-800 pb-2">{t('vault.ui.protocol_instructions')}</h4>
                      <ul className="space-y-4">
                        {(selectedExercise.instructions || []).map((step, i) => (
                          <li key={step.id} className="flex gap-4 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 group">
                            <span className="w-6 h-6 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors flex items-center justify-center text-[10px] font-black shrink-0">{i+1}</span>
                            <span className="leading-relaxed">
                              {step.text || (step.key ? t(step.key) : '')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-6 pt-6 border-t border-slate-50 dark:border-slate-800">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocol Intelligence ({comments.length})</h4>
                      <div className="space-y-4">
                        <div className="flex gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border-2 border-white dark:border-slate-800 shrink-0 shadow-sm">
                            {user.profilePictureUrl ? <img src={user.profilePictureUrl} className="w-full h-full object-cover" alt="" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold">{user.username.charAt(0)}</div>}
                          </div>
                          <div className="flex-1 relative group">
                            <textarea 
                              value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add calibration feedback..."
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 pr-12 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all resize-none h-12 no-scrollbar"
                            />
                            <button onClick={handlePostComment} disabled={isPosting || !newComment.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg disabled:opacity-0">
                              {isPosting ? <i className="fas fa-atom fa-spin text-xs"></i> : <i className="fas fa-paper-plane text-xs"></i>}
                            </button>
                          </div>
                        </div>
                        <div className="space-y-6 max-h-80 overflow-y-auto no-scrollbar pr-2">
                          <AnimatePresence mode="popLayout">
                            {comments.map(c => (
                              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                                className="group/comment p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-950/50 border border-slate-100/50 dark:border-slate-800/50 relative"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-lg bg-indigo-600/10 text-indigo-400 flex items-center justify-center text-[8px] font-black border border-indigo-500/20 uppercase">
                                      {c.userAvatar ? <img src={c.userAvatar} className="w-full h-full object-cover rounded-lg" alt="" /> : c.username.charAt(0)}
                                    </div>
                                    <p className="text-[10px] font-black text-slate-900 dark:text-white tracking-tight">{c.username}</p>
                                  </div>
                                  {c.userId === user.id && (
                                    <div className="flex gap-1 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                                      <button onClick={() => { setEditingCommentId(c.id); setEditContent(c.content); }} className="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-indigo-600 flex items-center justify-center transition-all"><i className="fas fa-pen text-[8px]"></i></button>
                                      <button onClick={() => handleDeleteComment(c.id)} className="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-all"><i className="fas fa-trash text-[8px]"></i></button>
                                    </div>
                                  )}
                                </div>
                                {editingCommentId === c.id ? (
                                  <div className="space-y-2">
                                    <textarea value={editContent} onChange={e => setEditContent(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3 text-xs font-semibold outline-none h-16 no-scrollbar" />
                                    <div className="flex justify-end gap-2">
                                      <button onClick={() => setEditingCommentId(null)} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[8px] font-black uppercase">Cancel</button>
                                      <button onClick={() => handleUpdateComment(c.id)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-[8px] font-black uppercase text-white shadow-lg shadow-indigo-100">Sync</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed px-1">{c.content}</p>
                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {apiService.getSupportedReactions().map(ref => {
                                        const summary = (c.reactions || []).find((r: any) => r.key === ref.key) || { count: 0, you: false };
                                        const count = summary.count || 0;
                                        const isActive = (summary as any).you === true;
                                        if (count === 0 && !isActive) return null;
                                        return (
                                          <motion.button 
                                            key={ref.key} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                                            onClick={() => handleToggleReaction(c.id, ref.key)}
                                            className={`px-2 py-1 rounded-full border text-[10px] flex items-center gap-1.5 transition-all ${isActive ? 'bg-indigo-600 border-indigo-500 text-white shadow-md' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-400'}`}
                                          >
                                            <span>{ref.emoji}</span>
                                            {count > 0 && <span className="font-black">{count}</span>}
                                          </motion.button>
                                        );
                                      })}
                                      <div className="relative group/emojis">
                                        <button className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all text-[10px]">
                                          <i className="fas fa-plus"></i>
                                        </button>
                                        <div className="absolute bottom-full left-0 mb-2 p-1.5 bg-white dark:bg-slate-800 rounded-full border border-slate-100 dark:border-slate-700 shadow-2xl flex gap-1.5 opacity-0 invisible group-hover/emojis:opacity-100 group-hover/emojis:visible transition-all">
                                          {apiService.getSupportedReactions().map(ref => (
                                            <button key={ref.key} onClick={() => handleToggleReaction(c.id, ref.key)} className="w-7 h-7 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 rounded-full text-base hover:scale-125 transition-all">
                                              {ref.emoji}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-4 pt-6 border-t border-slate-50 dark:border-slate-800">
                      <button onClick={() => { alert("Protocol Transferred to Engine."); setSelectedExercise(null); }} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-indigo-100 active:scale-95 transition-all flex items-center justify-center gap-3">
                        <i className="fas fa-play text-[8px]"></i> Launch Drill
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </LibraryErrorBoundary>
    );
  }

  export default Library;