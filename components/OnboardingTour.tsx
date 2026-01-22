
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface TourStep {
  targetId?: string;
  titleKey: string;
  descKey: string;
  position?: 'bottom' | 'top' | 'right' | 'left' | 'center';
}

const TOUR_STEPS: TourStep[] = [
  { 
    titleKey: 'tour.welcomeTitle', 
    descKey: 'tour.welcomeDesc', 
    position: 'center' 
  },
  { 
    targetId: 'stat-cards', 
    titleKey: 'tour.dashboardTitle', 
    descKey: 'tour.dashboardDesc', 
    position: 'bottom' 
  },
  { 
    targetId: 'nav-protocols', 
    titleKey: 'tour.protocolsTitle', 
    descKey: 'tour.protocolsDesc', 
    position: 'right' 
  },
  { 
    targetId: 'nav-engine', 
    titleKey: 'tour.coachTitle', 
    descKey: 'tour.coachDesc', 
    position: 'right' 
  },
  { 
    targetId: 'nav-nutrition', 
    titleKey: 'tour.nutritionTitle', 
    descKey: 'tour.nutritionDesc', 
    position: 'right' 
  },
  { 
    targetId: 'nav-community', 
    titleKey: 'tour.communityTitle', 
    descKey: 'tour.communityDesc', 
    position: 'right' 
  },
];

interface OnboardingTourProps {
  onComplete: () => void;
}

const OnboardingTour: React.FC<OnboardingTourProps> = ({ onComplete }) => {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, height: 0 });

  const updateSpotlight = useCallback(() => {
    const step = TOUR_STEPS[currentStep];
    if (!step.targetId) {
      setCoords({ top: 0, left: 0, width: 0, height: 0 });
      return;
    }

    const el = document.getElementById(step.targetId);
    if (el) {
      const rect = el.getBoundingClientRect();
      setCoords({
        top: rect.top - 8,
        left: rect.left - 8,
        width: rect.width + 16,
        height: rect.height + 16,
      });
    }
  }, [currentStep]);

  useEffect(() => {
    updateSpotlight();
    window.addEventListener('resize', updateSpotlight);
    return () => window.removeEventListener('resize', updateSpotlight);
  }, [updateSpotlight]);

  const [finished, setFinished] = useState(false);
  const next = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setFinished(true);
      onComplete();
    }
  };

  const back = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const step = TOUR_STEPS[currentStep];

  if (finished) return null;
  return (
    <div className="fixed inset-0 z-[1000] overflow-hidden">
      {/* Dimmed Overlay with Spotlight */}
      <motion.div 
        className="absolute inset-0 bg-slate-950/80 pointer-events-none"
        style={{
          clipPath: step.targetId 
            ? `polygon(0% 0%, 0% 100%, ${coords.left}px 100%, ${coords.left}px ${coords.top}px, ${coords.left + coords.width}px ${coords.top}px, ${coords.left + coords.width}px ${coords.top + coords.height}px, ${coords.left}px ${coords.top + coords.height}px, ${coords.left}px 100%, 100% 100%, 100% 0%)`
            : 'none'
        }}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className={`absolute z-[1010] w-full max-w-sm pointer-events-auto transition-all duration-500`}
          style={
            step.position === 'center' 
              ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
              : step.position === 'right'
                ? { top: coords.top, left: coords.left + coords.width + 24 }
                : { top: coords.top + coords.height + 24, left: Math.max(24, coords.left) }
          }
        >
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] shadow-2xl border border-white/20 dark:border-slate-800 relative group overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <i className="fas fa-microchip text-6xl"></i>
            </div>
            
            <p className="text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-[0.3em] mb-4">
              Step {currentStep + 1} / {TOUR_STEPS.length}
            </p>
            
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter mb-4 uppercase">
              {t(step.titleKey)}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm leading-relaxed mb-10">
              {t(step.descKey)}
            </p>

            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {currentStep > 0 && (
                  <button 
                    onClick={back}
                    className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    {t('tour.back')}
                  </button>
                )}
                <button 
                  onClick={() => { setFinished(true); onComplete(); }}
                  className="px-6 py-3 text-slate-400 hover:text-slate-600 font-black text-[10px] uppercase tracking-widest"
                >
                  {t('tour.skip')}
                </button>
              </div>
              <button 
                onClick={next}
                className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all"
              >
                {currentStep === TOUR_STEPS.length - 1 ? t('tour.finish') : t('tour.next')}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default OnboardingTour;
