import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User, CommunityPost, PostCategory, PostModerationMeta } from '../types';
import { communityService } from '../services/communityService';
import { lifestyleService } from '../services/lifestyleService';
import { moderationMetaService } from '../services/moderationMetaService';
import { reportService } from '../services/reportService';
import { broadcaster } from '../services/broadcasterService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface CommunityProps {
  user: User;
}

const CATEGORIES: { id: PostCategory; icon: string }[] = [
  { id: 'lifestyle', icon: 'fa-bolt' },
  { id: 'fitness', icon: 'fa-dumbbell' },
  { id: 'nutrition', icon: 'fa-apple-whole' },
  { id: 'mental_health', icon: 'fa-brain' },
  { id: 'productivity', icon: 'fa-briefcase' },
  { id: 'daily_wins', icon: 'fa-trophy' },
];

const ALLOWED_REACTIONS = ['❤️', '🔥', '👏'];

const Community: React.FC<CommunityProps> = ({ user }) => {
  const { t } = useTranslation();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});
  const [reactionError, setReactionError] = useState<string | null>(null);
  const [modMeta, setModMeta] = useState<Record<string, PostModerationMeta>>(moderationMetaService.getMeta());
  const [isLoading, setIsLoading] = useState(true);
  const [reactionsData, setReactionsData] = useState<{
    counts: Record<string, Record<string, number>>;
    myReactions: Record<string, string | null>;
  }>({ counts: {}, myReactions: {} });
  
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PostCategory>('lifestyle');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [motivation, setMotivation] = useState('');

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      const rawPosts = await communityService.getPublicFeed();
      const metaStore = moderationMetaService.getMeta();
      setModMeta(metaStore);
      const visiblePosts = rawPosts
        .map(p => ({
          ...p,
          ...metaStore[p.id],
          content: metaStore[p.id]?.contentOverride || p.content,
          reportCount: reportService.getCountForTarget(p.id)
        }))
        .filter(p => !p.isDeleted && !p.isHidden)
        .sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      setPosts(visiblePosts);
      const counts: Record<string, Record<string, number>> = {};
      const myReactions: Record<string, string | null> = {};
      visiblePosts.forEach(p => {
        counts[p.id] = communityService.getPostReactions ? communityService.getPostReactions(p.id) : {};
        myReactions[p.id] = communityService.getUserReactionForPost ? communityService.getUserReactionForPost(p.id, user.id) : null;
      });
      setReactionsData({ counts, myReactions });
    } catch (err) {
      console.error('Failed to load community feed:', err);
      setPostError('Community feed loading with local data.');
    } finally {
      setIsLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    communityService.syncUserSession(user);
    refreshData();
    setMotivation(communityService.getDailyMotivation());
    // BROADCASTER: Global Listener
    const unsubs = [
      broadcaster.subscribe('POST_CHANGE', refreshData),
      broadcaster.subscribe('MODERATION_CHANGE', refreshData),
      broadcaster.subscribe('REPORT_CHANGE', refreshData)
    ];
    return () => unsubs.forEach(u => u());
  }, [user, refreshData]);

  const handleSendPost = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setPostError(null);
    if (!newPostContent.trim()) return;
    setIsPosting(true);
    try {
      await communityService.addPost(user, newPostContent, selectedCategory, isAnonymous);
      setNewPostContent('');
    } catch (err: any) {
      setPostError(err.message || 'Failed to post');
    } finally {
      setIsPosting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendPost();
    }
  };

  const handleDelete = async (postId: string) => {
    if (!window.confirm(t('common.confirmPurge'))) return;
    setDeleting(prev => ({ ...prev, [postId]: true }));
    try {
      await communityService.deletePost(postId, user.id);
    } catch (err: any) {
      setPostError(err.message || 'Delete failed');
    } finally {
      setDeleting(prev => ({ ...prev, [postId]: false }));
    }
  };

  const handleReaction = (postId: string, emoji: string) => {
    if (modMeta[postId]?.commentsDisabled) return;
    setReactionError(null);
    try {
      // optimistic local update
      communityService.addOrUpdateReaction(postId, user.id, emoji);
      // also attempt to sync with backend (fire-and-forget)
      communityService.toggleReaction(postId, user.id, emoji).catch((err: any) => {
        setReactionError(err.message || 'Reaction sync failed');
      });
    } catch (err: any) {
      setReactionError(err.message || 'Reaction failed');
    }
    // broadcaster handles refresh
  };

  const isDailyComplete = useMemo(() => 
    lifestyleService.checkDailyCompletion(user.lifestyleTasks || []),
    [user.lifestyleTasks]
  );

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-700 pb-20">
      <div className="glass-panel p-10 rounded-[48px] border border-indigo-100/50 dark:border-slate-800 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-8xl"><i className="fas fa-quote-right"></i></div>
        <p className="text-indigo-600 dark:text-indigo-400 text-[11px] font-black uppercase tracking-[0.3em] mb-4">{t('community.dailySync')}</p>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter italic leading-tight">"{motivation}"</h2>
      </div>

      <AnimatePresence>
        {isDailyComplete && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-1 rounded-[48px] bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 animate-gradient-x shadow-2xl">
            <div className="glass-panel p-10 rounded-[46px] text-center space-y-4">
              <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto shadow-xl text-indigo-600"><i className="fas fa-medal text-2xl"></i></div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">{t('community.protocolComplete')}</h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium max-w-md mx-auto">{t('community.bioOutput')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-panel p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-100/50 dark:shadow-none">
        <form onSubmit={handleSendPost} className="space-y-6">
          {postError && (
            <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900 text-rose-600 rounded-xl text-sm font-black">{postError}</div>
          )}
          <textarea
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('community.placeholder')}
            className="w-full h-32 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 font-semibold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none placeholder:text-slate-400"
            disabled={isPosting}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
              {CATEGORIES.map(cat => (
                <button key={cat.id} type="button" onClick={() => setSelectedCategory(cat.id)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${selectedCategory === cat.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600 dark:text-slate-500'}`}>
                  <i className={`fas ${cat.icon} mr-2`}></i> {t(`community.categories.${cat.id}`)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} className="hidden" />
                <div className={`w-10 h-6 rounded-full relative transition-all ${isAnonymous ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isAnonymous ? 'left-5' : 'left-1'}`}></div>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-slate-600">{t('common.anonymous')}</span>
              </label>
              <button type="submit" disabled={!newPostContent.trim() || isPosting} className="px-10 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl hover:scale-105 transition-all disabled:opacity-30 disabled:scale-100">
                {isPosting ? t('common.loading') : t('community.send')}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {isLoading ? (
            <div className="py-24 text-center">
              <i className="fas fa-spinner fa-spin text-indigo-600 text-4xl mb-6"></i>
              <p className="font-black uppercase tracking-[0.5em] text-xs text-slate-500">{t('common.loading')}</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="py-24 text-center opacity-30">
               <i className="fas fa-satellite-dish text-6xl mb-6"></i>
               <p className="font-black uppercase tracking-[0.5em] text-xs text-slate-500 leading-loose">{t('community.awaiting')}</p>
            </div>
          ) : posts.map((post) => {
            const isOwner = post.createdBy === user.id;
            const myReaction = reactionsData.myReactions[post.id];
            const counts = reactionsData.counts[post.id] || { '❤️': 0, '🔥': 0, '👏': 0 };
            const isMuted = modMeta[post.id]?.commentsDisabled;

            return (
              <motion.div
                key={post.id} layout
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                className={`glass-panel p-10 rounded-[48px] border group relative shadow-sm hover:shadow-xl transition-all ${post.isPinned ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/10' : 'border-slate-100 dark:border-slate-800'}`}
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-3xl flex items-center justify-center text-white shadow-lg ${post.isAnonymous ? 'bg-slate-400' : 'bg-indigo-600'}`}>
                      <i className={`fas ${post.isAnonymous ? 'fa-user-secret' : 'fa-user'} text-lg`}></i>
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="font-black text-slate-900 dark:text-white tracking-tight text-lg">{post.username}</h4>
                        {post.isPinned && <i className="fas fa-thumbtack text-indigo-500 text-xs rotate-45"></i>}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">
                        {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {t('community.syncGradeActive')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-400">
                      {t(`community.categories.${post.category}`)}
                    </div>
                    {isOwner && (
                      <button onClick={() => handleDelete(post.id)} className="w-10 h-10 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-300 hover:text-rose-500 transition-all flex items-center justify-center" title={t('common.purge')}><i className="fas fa-trash-can"></i></button>
                    )}
                  </div>
                </div>
                <p className="text-2xl font-semibold text-slate-700 dark:text-slate-200 leading-relaxed mb-10 whitespace-pre-wrap tracking-tight">
                  {post.content}
                </p>
                {isMuted ? (
                  <div className="p-6 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('community.interactionMuted')}</p>
                  </div>
                ) : (
                  <div className="flex gap-4">
                    {ALLOWED_REACTIONS.map((emoji) => {
                      const isActive = myReaction === emoji;
                      const count = counts[emoji] || 0;
                      return (
                        <button
                          key={emoji} onClick={() => handleReaction(post.id, emoji)}
                          className={`px-6 py-3 rounded-[24px] border transition-all flex items-center gap-3 group/reaction ${isActive ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-slate-50 dark:bg-slate-900/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border-slate-100 dark:border-slate-800'}`}
                        >
                          <span className={`text-lg transition-transform group-hover/reaction:scale-125 ${isActive ? 'grayscale-0' : 'grayscale group-hover/reaction:grayscale-0'}`}>{emoji}</span>
                          <span className={`text-sm font-black ${isActive ? 'text-white' : 'text-slate-400 group-hover/reaction:text-indigo-600'}`}>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <p className="text-center text-[10px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.6em] py-16">{t('community.purgeInfo')}</p>
    </div>
  );
};

export default Community;
