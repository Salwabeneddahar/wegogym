import React, { useState, useRef, useEffect } from 'react';
import { User, AppView, Goal } from '../types';
import { apiService } from '../services/apiService';
import { validationService } from '../services/validationService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';
import ImageSelector from './ImageSelector';

interface ProfileProps {
  user: User;
  onUpdateUser: (u: User) => void;
  onNavigate: (view: AppView) => void;
}

const GOAL_DETAILS: Record<Goal, { icon: string; color: string; descKey: string }> = {
  'Bulking': { icon: 'fa-dumbbell', color: 'text-rose-500', descKey: 'nutrition.targets' },
  'Cutting': { icon: 'fa-scissors', color: 'text-emerald-500', descKey: 'nutrition.targets' },
  'Maintenance': { icon: 'fa-scale-balanced', color: 'text-indigo-500', descKey: 'nutrition.targets' },
  'Endurance': { icon: 'fa-person-running', color: 'text-amber-500', descKey: 'nutrition.targets' }
};

const Profile: React.FC<ProfileProps> = ({ user, onUpdateUser, onNavigate }) => {
  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-t-indigo-600 border-gray-200 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg font-bold text-slate-700 dark:text-slate-300">Loading profile...</p>
        </div>
      </div>
    );
  }
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: user.username,
    goal: user.goal,
    age: user.age,
    height: user.height,
    weight: user.weight
  });
  // Keep form in sync if upstream `user` changes (avoid stale/undefined fields)
  useEffect(() => {
    if (!user) return;
    setFormData({
      username: user.username || '',
      goal: (user.goal as any) || 'Maintenance',
      age: user.age || 0,
      height: user.height || 0,
      weight: user.weight || 0
    });
  }, [user]);
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isAcquiringPfp, setIsAcquiringPfp] = useState(false);
  const [isGoalDropdownOpen, setIsGoalDropdownOpen] = useState(false);

  const goals: Goal[] = ['Bulking', 'Cutting', 'Maintenance', 'Endurance'];
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsGoalDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUpdateProfile = async () => {
    setValidationError(null);
    const errUsername = validationService.validateUsername(formData.username);
    const errAge = validationService.validateAge(formData.age);
    const errHeight = validationService.validateHeight(formData.height);
    const errWeight = validationService.validateWeight(formData.weight);

    const error = errUsername || errAge || errHeight || errWeight;
    if (error) {
      setValidationError(error);
      return;
    }

    setIsLoading(true);
    try {
      const updatedUser = await apiService.updateProfile(user.id, formData);
      onUpdateUser(updatedUser);
      setIsEditing(false);
    } catch (err: any) {
      const msg = err?.message || 'Sync failed.';
      setValidationError(msg);
      // handle auth expiry
      if (msg.includes('401') || /unauthorized/i.test(msg) || msg.includes('Forbidden') || msg.includes('403')) {
        try { localStorage.removeItem('wegogym_access_token'); } catch {}
        window.location.reload();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const cancelEditing = () => {
    setFormData({
      username: user.username,
      goal: user.goal,
      age: user.age,
      height: user.height,
      weight: user.weight
    });
    setValidationError(null);
    setIsEditing(false);
    setIsGoalDropdownOpen(false);
  };

  const handleImageAcquired = async (base64: string) => {
    setIsLoading(true);
    try {
      const updatedUser = await apiService.updateProfile(user.id, { profilePictureUrl: base64 });
      onUpdateUser(updatedUser);
    } catch (err: any) {
      const msg = err?.message || 'Bio-mirror update failed.';
      setValidationError(msg);
      if (msg.includes('401') || /unauthorized/i.test(msg) || msg.includes('Forbidden') || msg.includes('403')) {
        try { localStorage.removeItem('wegogym_access_token'); } catch {}
        window.location.reload();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-24 page-transition px-4">
      <ImageSelector 
        isOpen={isAcquiringPfp} 
        onClose={() => setIsAcquiringPfp(false)} 
        onImageCaptured={handleImageAcquired}
        title={t('common.capture')}
        defaultFacingMode="user"
      />

      <div className="glass-panel p-6 md:p-12 rounded-[48px] border border-white/60 dark:border-slate-800 shadow-2xl relative overflow-hidden">
        {/* Ambient Neural Background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full -mr-32 -mt-32 blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/5 rounded-full -ml-32 -mb-32 blur-[80px] pointer-events-none"></div>
        
        <AnimatePresence>
          {validationError && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-10 p-4 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 text-xs font-black rounded-2xl text-center uppercase tracking-widest shadow-sm"
            >
              <i className="fas fa-triangle-exclamation mr-2"></i>
              {validationError}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-12 lg:gap-16 relative z-10">
          {/* Left: Bio-Mirror Profile Picture */}
          <div className="relative shrink-0">
            <motion.div 
              whileHover={{ scale: 1.02 }}
              className="w-48 h-48 md:w-56 md:h-56 rounded-[56px] md:rounded-[64px] overflow-hidden border-[6px] border-white dark:border-slate-800 shadow-2xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center relative"
            >
              {user.profilePictureUrl ? (
                <img src={user.profilePictureUrl} className="w-full h-full object-cover" alt="Profile" />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300 dark:text-slate-700">
                  <i className="fas fa-dna text-6xl mb-3 opacity-20"></i>
                  <span className="text-[10px] font-black uppercase tracking-widest">{t('common.anonymous')}</span>
                </div>
              )}
              {isLoading && (
                <div className="absolute inset-0 bg-indigo-900/40 backdrop-blur-md flex items-center justify-center">
                  <i className="fas fa-atom fa-spin text-white text-4xl"></i>
                </div>
              )}
            </motion.div>
            <button 
              onClick={() => setIsAcquiringPfp(true)}
              className="absolute -bottom-2 -right-2 w-14 h-14 bg-indigo-600 text-white rounded-3xl flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all border-4 border-white dark:border-slate-800"
            >
              <i className="fas fa-camera text-xl"></i>
            </button>
          </div>

          {/* Right: Bio-Data Core Interface */}
          <div className="flex-1 w-full flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-center sm:items-start gap-6 mb-12">
              <div className="text-center sm:text-left flex-1 min-w-0">
                {!isEditing ? (
                  <div className="animate-in fade-in slide-in-from-left-4">
                    <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter mb-2 truncate max-w-full">
                      {user.username}
                    </h2>
                    <p className="text-indigo-600 dark:text-indigo-400 font-black uppercase text-[10px] tracking-[0.4em] flex items-center justify-center sm:justify-start gap-2">
                      {t('profile.neuralId')}: 
                      <span className="text-slate-400 font-mono select-all text-[9px]">{user.id.toUpperCase()}</span>
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 animate-in fade-in zoom-in-95 w-full">
                    <label className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.3em] ml-1">{t('profile.updateNicknameLabel')}</label>
                    <input 
                      type="text" 
                      value={formData.username}
                      autoFocus
                      onChange={(e) => setFormData({...formData, username: e.target.value})}
                      className="text-3xl md:text-5xl font-black bg-slate-50 dark:bg-slate-900/50 border-2 border-slate-100 dark:border-slate-800 rounded-3xl px-6 py-4 text-slate-900 dark:text-white outline-none w-full tracking-tighter shadow-inner focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all min-h-[52px] md:min-h-[48px]"
                      placeholder={t('profile.nicknamePlaceholder')}
                    />
                  </div>
                )}
              </div>
              
              <div className="flex gap-3 shrink-0">
                {isEditing ? (
                  <>
                    <button 
                      onClick={cancelEditing}
                      className="min-h-[52px] md:min-h-[48px] px-6 md:px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95 flex items-center justify-center"
                    >
                      {t('common.discard')}
                    </button>
                    <button 
                      onClick={handleUpdateProfile}
                      disabled={isLoading}
                      className="min-h-[52px] md:min-h-[48px] px-6 md:px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-indigo-200 dark:shadow-indigo-900/20 active:scale-95 flex items-center justify-center gap-2"
                    >
                      {isLoading ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-cloud-arrow-up"></i>}
                      {t('profile.syncBio')}
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="min-h-[52px] md:min-h-[48px] px-6 md:px-10 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2"
                  >
                    <i className="fas fa-pen-to-square"></i>
                    {t('profile.editProfile')}
                  </button>
                )}
              </div>
            </div>

            {/* Biometric Vital Matrix - Fixed Grid & Overflows */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              {[
                { label: t('profile.weight'), value: formData.weight, unit: t('common.weight_kg') || 'KG', key: 'weight', type: 'number' },
                { label: t('profile.height'), value: formData.height, unit: t('common.height_cm') || 'CM', key: 'height', type: 'number' },
                { label: t('profile.age'), value: formData.age, unit: user.language === 'en' ? 'YRS' : '岁', key: 'age', type: 'number' },
                { label: t('profile.targetGoal'), value: t(`profile.goal.${formData.goal}`), unit: '', key: 'goal', type: 'select' }
              ].map((item) => (
                <div key={item.key} className={`group/card transition-all duration-500 p-6 rounded-[36px] border flex flex-col justify-between min-w-0 ${isEditing ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-900 ring-4 ring-indigo-500/5 shadow-inner' : 'bg-slate-50/40 dark:bg-slate-900/30 border-slate-100 dark:border-slate-800'}`}>
                  <p className={`text-[9px] font-black uppercase tracking-widest mb-4 truncate ${isEditing ? 'text-indigo-500' : 'text-slate-400'}`}>{item.label}</p>
                  
                  {isEditing ? (
                    item.type === 'select' ? (
                      <div className="relative" ref={dropdownRef}>
                          <button
                            onClick={() => setIsGoalDropdownOpen(!isGoalDropdownOpen)}
                            className="w-full flex items-center justify-between bg-slate-100 dark:bg-slate-800 font-black text-slate-900 dark:text-white outline-none rounded-2xl px-3 py-3 text-[10px] border border-slate-200 dark:border-slate-700 hover:border-indigo-500/50 transition-all shadow-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {GOAL_DETAILS[formData.goal as Goal] ? (
                                <i className={`fas ${GOAL_DETAILS[formData.goal as Goal].icon} ${GOAL_DETAILS[formData.goal as Goal].color} shrink-0`}></i>
                              ) : (
                                <i className={`fas ${GOAL_DETAILS['Maintenance'].icon} ${GOAL_DETAILS['Maintenance'].color} shrink-0`}></i>
                              )}
                              <span className="truncate">{t(`profile.goal.${formData.goal || 'Maintenance'}`)}</span>
                            </div>
                            <motion.i 
                              animate={{ rotate: isGoalDropdownOpen ? 180 : 0 }}
                              className="fas fa-chevron-down shrink-0 ml-1 text-slate-400"
                            />
                          </button>
                        
                        <AnimatePresence>
                          {isGoalDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: -10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 8, scale: 1 }}
                              exit={{ opacity: 0, y: -10, scale: 0.95 }}
                              className="absolute top-full left-0 right-0 min-w-[200px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[28px] shadow-2xl z-[100] overflow-hidden p-2"
                            >
                              {goals.map((g) => (
                                <button
                                  key={g}
                                  onClick={() => {
                                    setFormData({...formData, goal: g});
                                    setIsGoalDropdownOpen(false);
                                  }}
                                  className={`w-full text-left px-4 py-2.5 rounded-xl transition-all flex items-center gap-3 ${
                                    formData.goal === g 
                                      ? 'bg-indigo-600 text-white shadow-lg' 
                                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                                  }`}
                                >
                                  <i className={`fas ${GOAL_DETAILS[g].icon} ${formData.goal === g ? 'text-white' : GOAL_DETAILS[g].color} w-4 text-center text-[10px]`}></i>
                                  <span className="text-[10px] font-black uppercase tracking-widest">{t(`profile.goal.${g}`)}</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          value={formData[item.key as keyof typeof formData] as any} 
                          onChange={(e) => setFormData({...formData, [item.key]: parseInt(e.target.value) || 0})}
                          className="w-full bg-slate-100 dark:bg-slate-800 font-black text-slate-900 dark:text-white outline-none rounded-2xl px-4 py-3 text-lg border border-slate-200 dark:border-slate-700 focus:border-indigo-500 transition-colors"
                        />
                        <span className="text-[9px] text-slate-400 font-black uppercase">{item.unit}</span>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-baseline gap-2 min-w-0">
                        {item.type === 'select' ? (
                          <div className="flex items-center gap-2 min-w-0">
                            {GOAL_DETAILS[(user.goal as Goal) || 'Maintenance'] ? (
                              <i className={`fas ${GOAL_DETAILS[(user.goal as Goal) || 'Maintenance'].icon} ${GOAL_DETAILS[(user.goal as Goal) || 'Maintenance'].color} text-lg shrink-0`}></i>
                            ) : (
                              <i className={`fas ${GOAL_DETAILS['Maintenance'].icon} ${GOAL_DETAILS['Maintenance'].color} text-lg shrink-0`}></i>
                            )}
                            <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              {item.value}
                            </p>
                          </div>
                        ) : (
                          <p className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                            {item.value}<span className="ml-1 text-[11px] opacity-40 font-bold uppercase tracking-widest">{item.unit}</span>
                          </p>
                        )}
                      </div>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-2 opacity-60 truncate">
                        {item.type === 'select' ? t('nutrition.targets') : t('profile.status')}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            {/* Status & Achievement Nodes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <motion.div 
                whileHover={{ y: -4 }}
                onClick={() => !isEditing && onNavigate(AppView.SUBSCRIBE)}
                className="p-8 md:p-10 bg-indigo-600 rounded-[48px] text-white relative overflow-hidden group cursor-pointer shadow-xl shadow-indigo-500/20"
              >
                <div className="absolute right-0 top-0 p-8 opacity-10 group-hover:scale-125 group-hover:rotate-12 transition-transform duration-700 pointer-events-none">
                  <i className="fas fa-crown text-8xl"></i>
                </div>
                <div className="relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.4em] mb-4 opacity-60">{t('profile.status')}</p>
                  <h4 className="text-2xl md:text-3xl font-black tracking-tight mb-2 truncate">
                    {/* FIXED: Plan localization */}
                    {t(`community.ownerBadges.${user.subscriptionPlan.toLowerCase()}`) || user.subscriptionPlan} Protocol
                  </h4>
                  <p className="text-[10px] opacity-80 font-bold uppercase tracking-widest flex items-center gap-2">
                    {t('profile.recalibrate')} <i className="fas fa-chevron-right text-[8px]"></i>
                  </p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ y: -4 }}
                className="p-8 md:p-10 bg-slate-900 dark:bg-slate-800 rounded-[48px] text-white relative overflow-hidden group border border-white/5 shadow-2xl"
              >
                <div className="absolute right-0 top-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
                  <i className="fas fa-fire text-8xl"></i>
                </div>
                <div className="relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.4em] mb-4 opacity-60">{t('profile.streak')}</p>
                  <h4 className="text-2xl md:text-3xl font-black tracking-tight mb-2 truncate">
                    {user.streakCount} {t('common.days')}
                  </h4>
                  <p className="text-[10px] opacity-80 font-bold uppercase tracking-widest">
                    {t('profile.keepActive')}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 text-center">
        <p className="text-[9px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.6em] transition-opacity hover:opacity-100 opacity-60">
          Biometric Signature Verified // Sync Grade 99.8% // Secure Node ID {user.id.slice(0,6)}
        </p>
      </div>
    </div>
  );
};

export default Profile;