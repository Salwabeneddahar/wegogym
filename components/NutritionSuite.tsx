
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { apiService } from '../services/apiService';
import { nutritionService } from '../services/nutritionService';
import { nutritionAIService, NutritionAdvice } from '../services/nutritionAIService';
import { validationService } from '../services/validationService';
import { MealLog, User, AppView, NutritionTargets, HydrationEntry } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';
import ImageSelector from './ImageSelector';

interface NutritionSuiteProps {
  user: User;
  onUpdateUser: (u: User) => void;
  onNavigate: (view: AppView) => void;
}

const NutritionSuite: React.FC<NutritionSuiteProps> = ({ user, onUpdateUser, onNavigate }) => {
  const { t, lang } = useTranslation();
  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center text-slate-500">{t('common.loading')}</div>
      </div>
    );
  }
  const [isUploading, setIsUploading] = useState(false);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [targetsError, setTargetsError] = useState<string | null>(null);
  const [waterLoading, setWaterLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<MealLog | null>(null);
  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [customWater, setCustomWater] = useState<string>('');
  const [aiAdvice, setAiAdvice] = useState<NutritionAdvice | null>(null);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isAcquiringImage, setIsAcquiringImage] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  
  const today = new Date().toISOString().split('T')[0];
  const hasAccess = user.subscriptionPlan !== 'Free';
  const [targets, setTargets] = useState<NutritionTargets>(
    user.nutritionTargets || nutritionService.getDefaultTargets(user.goal)
  );

  // Safe local aliases for potentially undefined arrays
  const meals = user.meals || [];
  const hydrationLog = user.hydrationLog || [];

  // Single Source of Truth for Hydration
  const hydrationGoal = 3000;
  const hydrationState = useMemo(() => {
    const intake = typeof user.waterIntake === 'number' ? user.waterIntake : 0;
    const pct = Math.min(100, Math.round((intake / hydrationGoal) * 100));
    return {
      intakeML: intake,
      goalML: hydrationGoal,
      percentage: pct,
      animationLevel: pct // Bound to state for motion engine
    };
  }, [user.waterIntake, hydrationGoal]);

  const dailyTotals = useMemo(() => nutritionService.getDailyTotals(meals), [meals]);

  // Generate nutrition advice based on current meals
  const generateAdvice = async () => {
    console.log('[NutritionSuite] generateAdvice called, meals:', meals.length);
    setIsGeneratingAdvice(true);
    setAiAdvice(null);
    setTargetsError(null);
    try {
      const advice = await nutritionAIService.analyzeDailyMacros(user);
      console.log('[NutritionSuite] Advice generated:', advice);
      setAiAdvice(advice);
    } catch (err: any) {
      console.error('[NutritionSuite] Failed to generate advice', err);
      setTargetsError(err?.message || 'Failed to generate advice');
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  useEffect(() => {
    if (meals.length > 0) {
      generateAdvice();
    }
  }, [meals, user.nutritionTargets]);

  const handleSaveTargets = async () => {
    setValidationError(null);
    const err = validationService.validateNutritionTargets(targets);
    if (err) {
      setValidationError(err);
      return;
    }
    setTargetsLoading(true);
    setTargetsError(null);
    try {
      const updatedUser = await apiService.updateProfile(user.id, { nutritionTargets: targets });
      onUpdateUser(updatedUser);
      setIsEditingTargets(false);
    } catch (err: any) {
      setTargetsError(err.message || 'Failed to save targets');
    } finally {
      setTargetsLoading(false);
    }
  };

  const handleWaterUpdate = async (amount: number) => {
    const current = typeof user.waterIntake === 'number' ? user.waterIntake : 0;
    const err = validationService.validateWaterIntake(amount, current, hydrationGoal);
    if (err) {
      alert(err);
      return;
    }
    setWaterLoading(true);
    try {
      const newVal = Math.max(0, current + amount);
      const newEntry: HydrationEntry = { time: new Date().toLocaleTimeString(), amount };
      const updatedLog = [...hydrationLog, newEntry];
      const updatedUser = { ...user, waterIntake: newVal, hydrationLog: updatedLog };
      onUpdateUser(updatedUser);
      await apiService.updateProfile(user.id, { waterIntake: newVal, hydrationLog: updatedLog });
    } catch (err: any) {
      alert(err.message || 'Failed to update hydration');
    } finally {
      setWaterLoading(false);
    }
  };

  const handleSetWater = async () => {
    const amount = parseInt(customWater);
    if (isNaN(amount)) return;
    
    const err = validationService.validateWaterIntake(0, amount, hydrationGoal);
    if (err) {
      alert(err);
      return;
    }

    setWaterLoading(true);
    try {
      const newEntry: HydrationEntry = { time: new Date().toLocaleTimeString(), amount };
      const updatedLog = [...hydrationLog, newEntry];
      onUpdateUser({ ...user, waterIntake: amount, hydrationLog: updatedLog });
      setCustomWater('');
      await apiService.updateProfile(user.id, { waterIntake: amount, hydrationLog: updatedLog });
    } catch (err: any) {
      alert(err.message || 'Failed to set water');
    } finally {
      setWaterLoading(false);
    }
  };

  const resetHydration = async () => {
    console.log("Reset button clicked");
    console.log(`Hydration before reset: ${user.waterIntake}ml`);

    setResetLoading(true);
    try {
      const resetIntake = 0;
      const resetLog: HydrationEntry[] = [];
      onUpdateUser({ 
        ...user, 
        waterIntake: resetIntake, 
        hydrationLog: resetLog 
      });
      await apiService.updateProfile(user.id, { 
        waterIntake: resetIntake, 
        hydrationLog: resetLog 
      });
      setResetFeedback(t('nutrition.reset') + " OK");
      setTimeout(() => setResetFeedback(null), 3000);
    } catch (error: any) {
      console.error("[Hydration] Reset Protocol Failed:", error);
      alert(error.message || t('common.error'));
    } finally {
      setResetLoading(false);
    }
  };

  const handleImageAcquired = async (base64: string) => {
    setIsUploading(true);
    try {
      const analysis = await apiService.aiAnalyzeMeal(base64.split(',')[1] || base64, lang);
      // Construct a full MealLog by merging AI analysis with defaults for required fields
      const newLog: MealLog = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: today,
        name: analysis.name || 'Unknown Meal',
        calories: analysis.calories || 0,
        protein: analysis.protein || 0,
        carbs: analysis.carbs || 0,
        fat: analysis.fat || 0,
        healthScore: analysis.healthScore || 0,
        pros: analysis.pros || [],
        cons: analysis.cons || [],
        improvementTip: analysis.improvementTip || 'No tip available',
        imageUrl: base64
      };
      onUpdateUser({ ...user, meals: [newLog, ...meals], points: (user.points || 0) + 15 });
    } catch (err: any) {
      alert(err?.message || t('common.cameraError'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-10 page-transition pb-20">
      <ImageSelector 
        isOpen={isAcquiringImage} 
        onClose={() => setIsAcquiringImage(false)} 
        onImageCaptured={handleImageAcquired}
        title={t('nutrition.acquire')}
        defaultFacingMode="environment"
      />

      <div className="lg:col-span-2 space-y-6 md:space-y-10">
        <div className="glass-panel p-6 md:p-10 rounded-[32px] md:rounded-[48px] flex flex-col md:flex-row items-center gap-8 md:gap-14 border border-slate-200/40 dark:border-slate-800 relative group">
          <button 
            onClick={() => { setValidationError(null); setIsEditingTargets(true); }}
            className="absolute top-6 right-6 md:top-8 md:right-8 w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all z-20 shadow-sm"
          >
            <i className="fas fa-sliders"></i>
          </button>

          <div className="relative w-40 h-40 md:w-56 md:h-56 flex-shrink-0">
            <svg className="w-full h-full transform -rotate-90 filter drop-shadow-xl" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="16" fill="none" className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="3" />
              <circle 
                cx="18" cy="18" r="16" fill="none" className="stroke-indigo-600" strokeWidth="3" 
                strokeDasharray={`${Math.min(100, (dailyTotals.calories / targets.calories) * 100)}, 100`} strokeLinecap="round" 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">{Math.max(0, targets.calories - dailyTotals.calories)}</span>
              <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{t('nutrition.remaining')}</span>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 w-full">
            {[
              { label: t('nutrition.protein'), val: dailyTotals.protein, target: targets.protein },
              { label: t('nutrition.carbs'), val: dailyTotals.carbs, target: targets.carbs },
              { label: t('nutrition.fat'), val: dailyTotals.fat, target: targets.fat }
            ].map((macro, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-800/50 p-4 md:p-6 rounded-[24px] md:rounded-[32px] border border-slate-100 dark:border-slate-700 relative overflow-hidden">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{macro.label}</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{macro.val}<span className="text-[10px] ml-1 opacity-40">/ {macro.target}g</span></p>
                <div className="mt-4 h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-indigo-600 rounded-full" 
                    style={{ width: `${Math.min(100, (macro.val / macro.target) * 100)}%` }}
                   ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {hasAccess && (
          <div className="glass-panel p-6 md:p-10 rounded-[32px] md:rounded-[48px] border border-indigo-100/50 dark:border-indigo-900/30 bg-indigo-50/10">
            <div className="flex justify-between items-center mb-6 md:8">
              <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                <i className="fas fa-brain text-indigo-600"></i>
                {t('nutrition.neuralNutritionist')}
              </h3>
              <button 
                onClick={generateAdvice}
                disabled={isGeneratingAdvice}
                className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-700"
              >
                {isGeneratingAdvice ? t('common.loading') : t('nutrition.recalibrate')}
              </button>
            </div>

            {aiAdvice ? (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className="p-4 md:p-6 bg-white dark:bg-slate-900/50 rounded-2xl md:rounded-3xl border border-indigo-100/50">
                  <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed italic text-sm md:text-base">
                    "{aiAdvice.analysis}"
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                      <i className="fas fa-plus-circle"></i> {t('nutrition.increase')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {aiAdvice.foodsToIncrease.map(food => (
                        <span key={food} className="px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-[10px] font-bold">
                          {food}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-2">
                      <i className="fas fa-minus-circle"></i> {t('nutrition.moderate')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {aiAdvice.foodsToDecrease.map(food => (
                        <span key={food} className="px-3 py-1 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-lg text-[10px] font-bold">
                          {food}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('nutrition.suggestions')}</p>
                  <ul className="space-y-2">
                    {aiAdvice.suggestions.map((s, i) => (
                      <li key={i} className="flex gap-3 text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">
                        <i className="fas fa-circle-check text-indigo-500 mt-1 shrink-0"></i>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="py-8 md:py-12 text-center text-slate-400">
                <i className="fas fa-satellite-dish text-2xl md:text-3xl mb-4 animate-pulse"></i>
                <p className="text-[10px] font-black uppercase tracking-widest">{t('nutrition.awaitingBio')}</p>
              </div>
            )}
          </div>
        )}

        <div className="glass-panel rounded-[32px] md:rounded-[48px] border border-slate-200/40 dark:border-slate-800 overflow-hidden">
          <div className="p-6 md:p-10 flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/40 dark:bg-slate-900/40">
            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t('nutrition.fuelLog')}</h3>
            <button 
              onClick={() => hasAccess ? setIsAcquiringImage(true) : onNavigate(AppView.SUBSCRIBE)}
              className={`w-full sm:w-auto px-6 md:px-8 py-3 md:py-4 ${hasAccess ? 'bg-indigo-600' : 'bg-slate-900 dark:bg-slate-800'} text-white rounded-xl md:rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 cursor-pointer hover:scale-105 transition-all shadow-xl shadow-indigo-100/30`}
            >
              <i className={`fas ${hasAccess ? 'fa-bolt-lightning' : 'fa-lock'}`}></i> 
              {hasAccess ? t('nutrition.acquire') : t('nutrition.unlock')}
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {isUploading && (
              <div className="p-12 md:p-24 text-center">
                <i className="fas fa-atom text-3xl md:text-4xl text-indigo-600 animate-spin mb-4 md:6"></i>
                <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest">{t('nutrition.analyzing')}</p>
              </div>
            )}
            {meals.length === 0 && !isUploading && (
              <div className="p-16 md:p-28 text-center text-slate-300">
                 <i className="fas fa-plate-wheat text-3xl md:text-4xl mb-4 md:6 opacity-20"></i>
                 <p className="text-[10px] font-bold uppercase tracking-widest">{t('nutrition.noMeals')}</p>
              </div>
            )}
            {meals.map((log) => (
              <div key={log.id} onClick={() => setSelectedMeal(log)} className="p-5 md:p-8 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all cursor-pointer group">
                <div className="flex items-center gap-4 md:gap-6">
                  <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl overflow-hidden shadow-md border-2 border-white dark:border-slate-700">
                    <img src={log.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&q=80'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={log.name} />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 dark:text-white text-base md:text-xl truncate max-w-[120px] sm:max-w-none">{log.name}</h4>
                    <p className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{log.timestamp} • {log.healthScore} {t('nutrition.hqScore')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 md:gap-8">
                  <div className="text-right">
                    <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{log.calories}</p>
                    <p className="text-[8px] md:text-[10px] font-bold text-slate-300 uppercase">{t('common.kcal').toUpperCase()}</p>
                  </div>
                  <i className="fas fa-arrow-right text-slate-300 group-hover:text-indigo-600 transition-colors hidden sm:block"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-panel p-6 md:p-10 rounded-[32px] md:rounded-[48px] border border-slate-200/40 dark:border-slate-800 flex flex-col h-fit sticky lg:top-32">
         <div className="flex justify-between items-center mb-6 md:8">
            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t('nutrition.hydration')}</h3>
            <button 
              onClick={resetHydration}
              className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-2 group/reset"
            >
              <i className="fas fa-rotate-left group-hover/reset:rotate-180 transition-transform duration-500"></i> {t('nutrition.reset')}
            </button>
         </div>

         <AnimatePresence>
           {resetFeedback && (
             <motion.div 
               initial={{ opacity: 0, y: -10 }} 
               animate={{ opacity: 1, y: 0 }} 
               exit={{ opacity: 0, y: -10 }}
               className="mb-4 text-center text-xs font-black text-emerald-500 uppercase tracking-widest"
             >
               {resetFeedback}
             </motion.div>
           )}
         </AnimatePresence>

         <div className="w-full h-[280px] md:h-[340px] bg-slate-100 dark:bg-slate-950/40 rounded-[40px] md:rounded-[60px] liquid-container relative overflow-hidden border-8 border-white dark:border-slate-800 shadow-2xl mb-8 md:10">
            <div className="liquid-reflection"></div>
            
            <motion.div 
              className="liquid-fill-neural w-full" 
              initial={false}
              animate={{ height: `${hydrationState.animationLevel}%` }}
              transition={{ 
                type: "spring", 
                damping: 30, 
                stiffness: 70,
                mass: 1 
              }}
            >
              <div className="liquid-wave"></div>
              <div className="liquid-wave"></div>
            </motion.div>

            <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none drop-shadow-md">
               <motion.span 
                 key={hydrationState.percentage}
                 initial={{ scale: 0.8, opacity: 0 }}
                 animate={{ scale: 1, opacity: hydrationState.percentage > 40 ? 1 : 0.2 }}
                 className={`text-5xl md:text-7xl font-black ${hydrationState.percentage > 40 ? 'text-white' : 'text-slate-900 dark:text-white'}`}
               >
                 {hydrationState.percentage}%
               </motion.span>
               <div className={`mt-2 flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-full backdrop-blur-md transition-colors duration-1000 ${hydrationState.percentage > 40 ? 'bg-white/20 text-white' : 'bg-slate-900/5 text-slate-500 dark:text-indigo-400'}`}>
                  <i className="fas fa-droplet text-[8px] md:text-xs"></i>
                  <span className="text-base md:text-lg font-black">{hydrationState.intakeML}<span className="text-xs ml-0.5 opacity-60">ml</span></span>
               </div>
            </div>
         </div>
         <div className="space-y-4">
            <div className="flex gap-3 md:gap-4">
               <button onClick={() => handleWaterUpdate(250)} className="flex-1 py-4 md:py-5 bg-indigo-600 text-white rounded-2xl md:rounded-3xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 hover:bg-indigo-700 flex flex-col items-center justify-center gap-1"><i className="fas fa-glass-water text-base md:text-lg"></i>250ml</button>
               <button onClick={() => handleWaterUpdate(500)} className="flex-1 py-4 md:py-5 bg-white dark:bg-slate-800 dark:text-white rounded-2xl md:rounded-3xl font-black text-[10px] uppercase tracking-widest border border-slate-100 dark:border-slate-700 shadow-sm active:scale-95 hover:bg-slate-50 flex flex-col items-center justify-center gap-1"><i className="fas fa-bottle-water text-base md:text-lg"></i>500ml</button>
            </div>
            <div className="relative group">
               <input type="number" value={customWater} onChange={(e) => setCustomWater(e.target.value)} placeholder={t('nutrition.manualIntake')} className="w-full min-h-[52px] md:min-h-[48px] p-4 md:p-5 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white font-bold text-xs md:text-sm" />
               <button onClick={handleSetWater} className="absolute right-2 top-1/2 -translate-y-1/2 px-3 md:px-4 py-1.5 md:py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg md:rounded-xl font-black text-[8px] md:text-[9px] uppercase tracking-widest">{t('common.set')}</button>
            </div>
         </div>
      </div>

      <AnimatePresence>
        {isEditingTargets && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 md:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/90 backdrop-blur-xl" onClick={() => setIsEditingTargets(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white dark:bg-slate-800 w-full max-w-xl rounded-[32px] md:rounded-[60px] p-6 md:p-12 shadow-2xl relative z-10">
              <h3 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tighter mb-6 md:8 text-center">{t('nutrition.protocolCalibration')}</h3>
              
              {validationError && (
                <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-500 dark:text-rose-400 rounded-2xl text-[11px] font-black text-center uppercase tracking-widest">
                  {validationError}
                </div>
              )}

              <div className="space-y-6 md:8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block text-center sm:text-left">{t('nutrition.calorieTarget')}</label>
                  <input type="range" min="800" max="10000" step="50" value={targets.calories} onChange={(e) => setTargets({...targets, calories: parseInt(e.target.value)})} className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full appearance-none accent-indigo-600" />
                  <div className="flex justify-between mt-2 font-black text-indigo-600 text-xs sm:text-sm">
                    <span>800</span>
                    <span className="text-lg md:text-xl">{targets.calories} {t('common.kcal')}</span>
                    <span>10000</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
                   {[
                     { l: t('nutrition.protein'), k: 'protein', max: 500 },
                     { l: t('nutrition.carbs'), k: 'carbs', max: 1000 },
                     { l: t('nutrition.fat'), k: 'fat', max: 300 }
                   ].map(macro => (
                     <div key={macro.k}>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{macro.l} (g)</label>
                        <input type="number" value={targets[macro.k as keyof NutritionTargets]} onChange={(e) => setTargets({...targets, [macro.k]: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl font-black text-slate-900 dark:text-white text-center" />
                     </div>
                   ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                   <button onClick={() => setIsEditingTargets(false)} className="order-2 sm:order-1 flex-1 min-h-[52px] md:min-h-[48px] py-4 md:py-5 bg-slate-50 dark:bg-slate-900 text-slate-400 rounded-2xl md:rounded-3xl font-black uppercase text-[10px] tracking-widest">{t('common.cancel')}</button>
                   <button onClick={handleSaveTargets} className="order-1 sm:order-2 flex-2 min-h-[52px] md:min-h-[48px] py-4 md:py-5 bg-indigo-600 text-white rounded-2xl md:rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-100">{t('nutrition.applyBiometrics')}</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedMeal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => setSelectedMeal(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="bg-white dark:bg-slate-800 w-full max-w-2xl md:max-w-3xl rounded-[32px] md:rounded-[48px] overflow-hidden shadow-2xl relative z-10">
               <div className="h-64 md:h-80 relative">
                  <img src={selectedMeal.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200&q=80'} className="w-full h-full object-cover" alt="" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  <button onClick={() => setSelectedMeal(null)} className="absolute top-6 right-6 md:top-8 md:right-8 w-10 h-10 md:w-12 md:h-12 bg-black/20 backdrop-blur-xl text-white rounded-full flex items-center justify-center hover:bg-black/40 transition-all"><i className="fas fa-times"></i></button>
               </div>
               <div className="p-6 md:p-10 space-y-6 md:space-y-8 max-h-[65vh] overflow-y-auto no-scrollbar">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                     <div>
                        <h3 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter">{selectedMeal.name}</h3>
                        <p className="text-slate-500 font-bold uppercase text-[9px] md:text-[10px] tracking-widest mt-2">{selectedMeal.timestamp} • {t('nutrition.hqScore')} {selectedMeal.healthScore}%</p>
                     </div>
                     <div className="text-left sm:text-right">
                        <p className="text-4xl md:text-5xl font-black text-indigo-600 tracking-tighter">{selectedMeal.calories}</p>
                        <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase mt-1">{t('nutrition.calories')}</p>
                     </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 md:gap-4">
                     {[
                       { l: t('nutrition.protein'), v: selectedMeal.protein },
                       { l: t('nutrition.carbs'), v: selectedMeal.carbs },
                       { l: t('nutrition.fat'), v: selectedMeal.fat }
                     ].map(m => (
                       <div key={m.l} className="p-4 md:p-5 bg-slate-50 dark:bg-slate-900 rounded-[16px] md:rounded-[24px] text-center border border-slate-100 dark:border-slate-700">
                          <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{m.l}</p>
                          <p className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{m.v}g</p>
                       </div>
                     ))}
                  </div>
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('nutrition.neuralInsights')}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed italic">"{selectedMeal.improvementTip}"</p>
                  </div>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NutritionSuite;
