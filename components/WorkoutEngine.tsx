// WorkoutEngine: client-side flow to pick a movement, set camera/coaching level, and stream frames to visionEngineService.
// Loads exercises via apiService (shared with admin vault), respects subscription gating, and syncs preferences locally.
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/apiService';
import { VaultExercise, AppView, CoachingLevel, VisionFeedback } from '../types';
import { visionEngineService } from '../services/visionEngineService';
import { userPreferenceService } from '../services/userPreferenceService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface WorkoutEngineProps {
  user: any;
  onNavigate: (view: AppView) => void;
}

const WorkoutEngine: React.FC<WorkoutEngineProps> = ({ user, onNavigate }) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1); // onboarding stepper within the workflow
  const [preferences, setPreferences] = useState(userPreferenceService.loadPreferences()); // stored locally
  const [isActive, setIsActive] = useState(false); // session running flag
  const [isLiveActive, setIsLiveActive] = useState(false); // AI connection indicator
  const [feedback, setFeedback] = useState<VisionFeedback | null>(null); // live feedback from visionEngineService
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<any>(null);
  const sessionStartRef = useRef<number | null>(null);

  const [exercises, setExercises] = useState<VaultExercise[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<VaultExercise | null>(null);

  // On mount: fetch exercises from backend (fallback seeded) and hydrate selection from preferences.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        let list = await apiService.getExercises();
        if (!list || list.length === 0) {
          list = [
            {
              id: 'mock_pushup',
              title: 'Push-Up',
              category: 'bodyweight',
              difficulty: 'beginner',
              targetMuscles: ['chest', 'triceps'],
              equipmentKey: 'none',
              mediaType: 'IMAGE',
              imageUrl: '',
              instructions: [
                { id: 'step1', text: 'Start in a plank position.' },
                { id: 'step2', text: 'Lower your body and push up.' }
              ],
              mediaAssets: [],
            }
          ];
        }
        if (!mounted) return;
        setExercises(list as VaultExercise[]);
        const prefId = preferences.selectedMovementId;
        const found = list.find((e: any) => e.id === prefId) || list[0] || null;
        setSelectedExercise(found as VaultExercise | null);
      } catch (err) {
        setExercises([
          {
            id: 'mock_pushup',
            title: 'Push-Up',
            category: 'bodyweight',
            difficulty: 'beginner',
            targetMuscles: ['chest', 'triceps'],
            equipmentKey: 'none',
            mediaType: 'IMAGE',
            imageUrl: '',
            instructions: [
              { id: 'step1', text: 'Start in a plank position.' },
              { id: 'step2', text: 'Lower your body and push up.' }
            ],
            mediaAssets: [],
          }
        ]);
        setSelectedExercise({
          id: 'mock_pushup',
          title: 'Push-Up',
          category: 'bodyweight',
          difficulty: 'beginner',
          targetMuscles: ['chest', 'triceps'],
          equipmentKey: 'none',
          mediaType: 'IMAGE',
          imageUrl: '',
          instructions: [
            { id: 'step1', text: 'Start in a plank position.' },
            { id: 'step2', text: 'Lower your body and push up.' }
          ],
          mediaAssets: [],
        });
      }
    })();
    return () => { mounted = false; };
  }, [preferences.selectedMovementId]);
  const hasAccess = user.subscriptionPlan !== 'Free';

  useEffect(() => {
    userPreferenceService.savePreferences(preferences);
  }, [preferences]);

  // Start camera + vision session: checks subscription, secure context, grabs getUserMedia, then streams frames.
  const handleStartSession = async () => {
    if (!hasAccess) return onNavigate(AppView.SUBSCRIBE);
    
    const isLocalHost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!window.isSecureContext && !isLocalHost) {
      alert(t('common.insecureContext'));
      // Fallback: route to Voice Assistant if camera unavailable on this origin
      onNavigate(AppView.VOICE_ASSISTANT);
      return;
    }

    setIsActive(true);
    setIsCameraLoading(true);
    setFeedback({ type: 'good', message: t('common.loading') });

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("MediaDevices API unavailable.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: "user",
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        }, 
        audio: false 
      });

      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        video.onloadedmetadata = async () => {
          try {
            await video.play();
            setIsCameraLoading(false);
            sessionStartRef.current = Date.now();
          } catch (e) {
            console.error("[VisionEngine] video.play() failure:", e);
          }
        };
      }

      if (!selectedExercise) {
        alert(t('workout.noMovementSelected'));
        setIsActive(false);
        setIsCameraLoading(false);
        return;
      }

      await visionEngineService.startSession(
        selectedExercise, 
        preferences.coachingLevel, 
        (f) => setFeedback(f)
      );
      
      setIsLiveActive(true);

      intervalRef.current = setInterval(() => {
        if (canvasRef.current && videoRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          ctx?.drawImage(videoRef.current, 0, 0, 1280, 720);
          const base64 = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
          visionEngineService.sendFrame(base64);
        }
      }, 1500);

    } catch (err: any) {
      console.error("[VisionEngine] Startup error:", err);
      const errorMsg = (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') 
        ? t('common.permissionDenied') + " Please check your browser's camera settings."
        : t('common.cameraError');
      alert(errorMsg);
      // Optional fallback to Voice Assistant if camera cannot start
      onNavigate(AppView.VOICE_ASSISTANT);
      setIsActive(false);
      setIsCameraLoading(false);
    }
  };

  // Stop streaming: close session, stop tracks, clear timers, log activity to backend.
  const handleStopSession = () => {
    visionEngineService.stopSession();
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsActive(false);
    setIsLiveActive(false);
    setFeedback(null);

    // Record simple session into user's activityHistory and persist via apiService
    try {
      const start = sessionStartRef.current || Date.now();
      const end = Date.now();
      const duration = Math.max(0, end - start);
      const sessionRecord = {
        id: `session-${start}`,
        exerciseId: selectedExercise?.id || 'unknown',
        startTime: new Date(start).toISOString(),
        endTime: new Date(end).toISOString(),
        durationMs: duration,
        createdAt: new Date().toISOString()
      } as any;

      if (user && user.id) {
        const existing = user.activityHistory || [];
        const updated = [sessionRecord, ...existing];
        apiService.updateProfile(user.id, { activityHistory: updated }).catch(e => {
          // fallback handled inside apiService; just log
          console.warn('Failed to persist session:', e);
        });
      }
    } catch (e) {
      console.warn('session logging failed', e);
    } finally {
      sessionStartRef.current = null;
    }
  };

  const StepIndicator = () => (
    <div className="flex gap-2 mb-8 md:12 justify-center">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className={`h-1 md:h-1.5 rounded-full transition-all duration-500 ${step >= i ? 'w-8 md:w-12 bg-indigo-600' : 'w-3 md:w-4 bg-slate-200 dark:bg-slate-800'}`}></div>
      ))}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 md:space-y-10 page-transition pb-20">
      {!isActive ? (
        <div className="glass-panel p-6 md:p-12 rounded-[32px] md:rounded-[56px] border border-slate-100 dark:border-slate-800 shadow-sm min-h-[500px] md:min-h-[600px] flex flex-col">
          <StepIndicator />

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div 
                key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col items-center justify-center text-center space-y-6 md:8"
              >
                <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-[24px] md:rounded-[32px] flex items-center justify-center text-3xl md:text-4xl">
                  <i className="fas fa-brain"></i>
                </div>
                <div className="px-4">
                  <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">{t('workout.aiCoach')}</h2>
                  <p className="text-sm md:text-lg text-slate-500 dark:text-slate-400 max-w-lg mx-auto mt-4 font-medium leading-relaxed">
                    {t('workout.realTime')}
                  </p>
                </div>
                <button 
                  onClick={() => setStep(2)}
                  className="px-8 md:px-12 py-4 md:py-5 bg-indigo-600 text-white rounded-[20px] md:rounded-[24px] font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100 hover:scale-105 transition-all"
                >
                  {t('workout.setup')}
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6 md:8 flex flex-col h-full"
              >
                <div className="text-center">
                  <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{t('workout.chooseMovement')}</h3>
                  <p className="text-sm text-slate-500">{t('workout.calibration')}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 flex-1">
                  {exercises.slice(0, 4).map(ex => (
                    <button
                      key={ex.id}
                      onClick={() => { setPreferences({...preferences, selectedMovementId: ex.id}); setSelectedExercise(ex); }}
                      className={`p-4 md:p-8 rounded-[24px] md:rounded-[36px] border text-left transition-all group ${
                        preferences.selectedMovementId === ex.id 
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/10 ring-4 ring-indigo-500/5' 
                          : 'border-slate-100 dark:border-slate-800 hover:border-indigo-200'
                      }`}
                    >
                      <h4 className={`text-lg md:text-xl font-black ${preferences.selectedMovementId === ex.id ? 'text-indigo-600' : 'text-slate-900 dark:text-white'}`}>{ex.labelKey ? t(ex.labelKey) : ex.title}</h4>
                      <p className="text-[10px] md:text-xs text-slate-400 mt-1 md:2 truncate">{ex.instructions?.[0]?.key ? t(ex.instructions[0].key) : (ex.instructions?.[0]?.text || '')}</p>
                    </button>
                  ))}
                </div>
                <div className="flex justify-between pt-6">
                  <button onClick={() => setStep(1)} className="text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">{t('common.back')}</button>
                  <button onClick={() => setStep(3)} className="px-8 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-[10px]">{t('common.continue')}</button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div 
                key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6 md:10"
              >
                <div className="text-center">
                  <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{t('workout.cameraSetup')}</h3>
                  <p className="text-sm text-slate-500">{t('workout.visibility')}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                   {[
                     { icon: 'fa-mobile-screen', label: t('workout.height'), desc: t('workout.heightDesc') },
                     { icon: 'fa-maximize', label: t('workout.visLabel'), desc: t('workout.visDesc') },
                     { icon: 'fa-sun', label: t('workout.lighting'), desc: t('workout.lightingDesc') }
                   ].map((item, i) => (
                     <div key={i} className="p-6 md:p-8 bg-slate-50 dark:bg-slate-900/50 rounded-[32px] md:rounded-[40px] text-center border border-slate-100 dark:border-slate-800 flex md:flex-col items-center md:justify-center gap-4 md:gap-0">
                        <div className="w-10 h-10 md:w-auto md:h-auto flex items-center justify-center shrink-0">
                           <i className={`fas ${item.icon} text-indigo-600 text-xl md:text-2xl md:mb-4`}></i>
                        </div>
                        <div className="text-left md:text-center">
                           <p className="font-black text-slate-900 dark:text-white text-xs md:text-sm uppercase mb-1 md:2">{item.label}</p>
                           <p className="text-[10px] md:text-[11px] text-slate-400 font-medium leading-relaxed">{item.desc}</p>
                        </div>
                     </div>
                   ))}
                </div>
                <div className="flex justify-between pt-6 md:pt-8">
                  <button onClick={() => setStep(2)} className="text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">{t('common.back')}</button>
                  <button onClick={() => setStep(4)} className="px-8 py-3.5 bg-indigo-600 text-white rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-[10px]">{t('common.ready')}</button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div 
                key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6 md:8"
              >
                <div className="text-center">
                  <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">{t('workout.coachingLevel')}</h3>
                  <p className="text-sm text-slate-500">{t('workout.intensity')}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  {(['Beginner', 'Intermediate', 'Advanced'] as CoachingLevel[]).map((level) => (
                    <button
                      key={level}
                      onClick={() => setPreferences({...preferences, coachingLevel: level})}
                      className={`p-6 md:p-8 rounded-[32px] md:rounded-[40px] border transition-all text-center ${
                        preferences.coachingLevel === level 
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20' 
                          : 'border-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <p className="font-black text-slate-900 dark:text-white mb-1 md:2">{t(`workout.${level.toLowerCase()}`)}</p>
                      <p className="text-[9px] md:text-[10px] text-slate-400 uppercase tracking-widest">
                        {level === 'Beginner' ? t('workout.safety') : level === 'Intermediate' ? t('workout.form') : t('workout.elite')}
                      </p>
                    </button>
                  ))}
                </div>
                <div className="flex justify-between pt-6 md:pt-8">
                  <button onClick={() => setStep(3)} className="text-slate-400 font-black uppercase text-[10px] tracking-widest px-4">{t('common.back')}</button>
                  <button onClick={() => setStep(5)} className="px-8 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl md:rounded-2xl font-black uppercase tracking-widest text-[10px]">{t('common.finalize')}</button>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div 
                key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col items-center justify-center text-center space-y-8 md:10"
              >
                <div className="relative">
                  <div className="w-24 h-24 md:w-32 md:h-32 bg-indigo-600 rounded-full flex items-center justify-center text-white text-3xl md:text-4xl shadow-2xl animate-pulse">
                    <i className="fas fa-video"></i>
                  </div>
                  <div className="absolute -top-1 -right-1 md:-top-2 md:-right-2 w-6 h-6 md:w-8 md:h-8 bg-emerald-500 rounded-full border-4 border-white dark:border-slate-800"></div>
                </div>
                <div className="px-4">
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">{t('workout.systemReady')}</h2>
                  <div className="flex flex-wrap gap-2 md:gap-3 justify-center mt-4">
                    <span className="px-3 md:px-4 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">{selectedExercise ? (selectedExercise.labelKey ? t(selectedExercise.labelKey) : selectedExercise.title) : ''}</span>
                    <span className="px-3 md:px-4 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest text-indigo-600">{t(`workout.${preferences.coachingLevel.toLowerCase()}`)}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 w-full max-w-xs px-4">
                  <button 
                    onClick={handleStartSession}
                    className="w-full py-4 md:py-5 bg-indigo-600 text-white rounded-[20px] md:rounded-[24px] font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100"
                  >
                    {t('common.launch')}
                  </button>
                  <button onClick={() => setStep(4)} className="text-slate-400 font-black uppercase text-[10px] tracking-widest py-2">{t('common.back')}</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 md:gap-10 lg:h-[80vh] relative">
          <div className="flex-1 bg-slate-950 rounded-[32px] md:rounded-[56px] overflow-hidden shadow-2xl relative border-[8px] md:border-[12px] border-white dark:border-slate-800 ring-1 ring-slate-100 dark:ring-slate-700 aspect-video lg:aspect-auto">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover scale-x-[-1] block relative z-[1]" 
            />
            <canvas ref={canvasRef} width={1280} height={720} className="hidden" />

            <div className="absolute inset-0 pointer-events-none p-4 md:p-10 flex flex-col justify-between z-10">
              <div className="flex justify-between items-start">
                <div className="glass-panel px-3 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl flex items-center gap-2 md:gap-4 text-white pointer-events-auto">
                  <div className={`w-2 h-2 md:w-3 md:h-3 rounded-full ${isLiveActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></div>
                  <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">{isLiveActive ? t('common.active') : t('common.linking')}</span>
                </div>
                <button 
                  onClick={() => setPreferences({...preferences, voiceEnabled: !preferences.voiceEnabled})}
                  className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl pointer-events-auto flex items-center justify-center transition-all ${
                    preferences.voiceEnabled ? 'bg-indigo-600 text-white' : 'bg-white/10 backdrop-blur-md text-white border border-white/20'
                  }`}
                >
                  <i className={`fas ${preferences.voiceEnabled ? 'fa-volume-high' : 'fa-volume-xmark'} text-sm md:text-base`}></i>
                </button>
              </div>

              {feedback && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[280px] sm:max-w-md mx-auto p-6 md:p-10 rounded-[32px] md:rounded-[48px] backdrop-blur-2xl border-2 text-center pointer-events-auto shadow-2xl transition-colors duration-500 ${
                    feedback.type === 'good' ? 'bg-emerald-500/20 border-emerald-500/40' :
                    feedback.type === 'adjust' ? 'bg-amber-500/20 border-amber-500/40' :
                    'bg-rose-500/20 border-rose-500/40'
                  }`}
                >
                  <i className={`fas ${
                    feedback.type === 'good' ? 'fa-check-circle text-emerald-500' :
                    feedback.type === 'adjust' ? 'fa-circle-exclamation text-amber-500' :
                    'fa-circle-xmark text-rose-500'
                  } text-2xl md:text-4xl mb-3 md:4`}></i>
                  <h3 className="text-lg md:text-2xl font-black text-white tracking-tight leading-tight px-2">{feedback.message}</h3>
                </motion.div>
              )}

              <div className="flex justify-center items-center pointer-events-auto">
                 <button 
                  onClick={handleStopSession}
                  className="px-8 md:px-10 py-4 md:py-5 bg-rose-500 text-white rounded-full font-black uppercase tracking-widest text-[9px] md:text-[10px] shadow-2xl hover:scale-105 transition-all"
                 >
                   {t('common.endSession')}
                 </button>
              </div>
            </div>

            {isCameraLoading && (
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-20 pointer-events-none">
                <i className="fas fa-circle-notch fa-spin text-white text-3xl"></i>
              </div>
            )}
          </div>

          <div className="w-full lg:w-80 xl:w-96 space-y-4 md:6">
            <div className="glass-panel p-6 md:p-8 rounded-[24px] md:rounded-[40px] border border-slate-100 dark:border-slate-800">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 md:4">{t('workout.movement')}</p>
                 <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{selectedExercise ? (selectedExercise.labelKey ? t(selectedExercise.labelKey) : selectedExercise.title) : ''}</h3>
               <p className="text-slate-500 text-xs mt-1 md:2">{selectedExercise ? t(`vault.categories.${selectedExercise.category}`) : ''} • {t(`workout.${preferences.coachingLevel.toLowerCase()}`)}</p>
            </div>

            <div className="glass-panel p-6 md:p-8 rounded-[24px] md:rounded-[40px] border border-slate-100 dark:border-slate-800 flex-1">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 md:6">{t('workout.targetAreas')}</p>
               <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 md:gap-4">
                  {selectedExercise && selectedExercise.targetMuscles && selectedExercise.targetMuscles.map(m => (
                    <div key={m} className="flex items-center gap-3">
                       <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-indigo-500"></div>
                       <span className="font-bold text-slate-600 dark:text-slate-300 text-xs md:sm">{t(`vault.muscles.${m}`)}</span>
                    </div>
                  ))}
               </div>
            </div>

            <div className="bg-slate-900 p-8 md:p-10 rounded-[32px] md:rounded-[48px] text-white relative overflow-hidden">
               <div className="absolute top-0 right-0 p-6 opacity-10"><i className="fas fa-microchip text-5xl md:6xl"></i></div>
               <p className="text-[10px] font-black uppercase tracking-widest mb-4 opacity-60">{t('workout.neuralPulse')}</p>
               <div className="space-y-4">
                  <div className="flex justify-between items-end">
                     <span className="text-3xl md:text-4xl font-black tracking-tighter">{isLiveActive ? '99.4%' : '--'}</span>
                     <span className="text-[8px] font-black uppercase tracking-widest opacity-40">{t('workout.integrity')}</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                     <motion.div 
                      initial={{ width: 0 }} animate={{ width: isLiveActive ? '99%' : '0%' }}
                      className="h-full bg-indigo-500" 
                     />
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutEngine;