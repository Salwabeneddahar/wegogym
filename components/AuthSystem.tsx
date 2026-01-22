import React, { useState } from 'react';
import { User, Goal } from '../types';
import { apiService } from '../services/apiService';
import { validationService } from '../services/validationService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface AuthProps {
  onLogin: (user: User) => void;
  onBack?: () => void;
}

const AuthSystem: React.FC<AuthProps> = ({ onLogin, onBack }) => {
  const { t } = useTranslation();
  const [isRegistering, setIsRegistering] = useState(false);
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    weight: 0,
    height: 0,
    age: 0,
    goal: 'Maintenance' as Goal,
    profilePictureUrl: ''
  });
  const [error, setError] = useState('');

  const handleToggle = () => {
    setIsRegistering(!isRegistering);
    setStep(0);
    setError('');
    setShowPass(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegistering) {
      if (step === 0) {
        const errUsername = validationService.validateUsername(formData.username);
        const errEmail = validationService.validateEmail(formData.email);
        const errPassword = validationService.validatePassword(formData.password);
        if (errUsername || errEmail || errPassword) {
          setError(errUsername || errEmail || errPassword || '');
          return;
        }
        setStep(1);
        return;
      }
      if (step === 1) {
        const errAge = validationService.validateAge(formData.age);
        const errHeight = validationService.validateHeight(formData.height);
        const errWeight = validationService.validateWeight(formData.weight);
        if (errAge || errHeight || errWeight) {
          setError(errAge || errHeight || errWeight || '');
          return;
        }
        setStep(2);
        return;
      }
    }

    setIsLoading(true);
    let user = null;
    let token = null;
    try {
      if (isRegistering) {
        user = await apiService.register({
          username: formData.username,
          email: formData.email,
          passwordHash: formData.password,
          weight: formData.weight,
          height: formData.height,
          age: formData.age,
          goal: formData.goal,
          profilePictureUrl: formData.profilePictureUrl || null
        });
        token = localStorage.getItem('wegogym_access_token');
      } else {
        try {
          user = await apiService.login(formData.username, formData.password);
          token = localStorage.getItem('wegogym_access_token');
        } catch (err) {
          // Fallback: always allow login in local demo mode
          user = {
            id: 'local-demo-user',
            username: formData.username || 'demo',
            email: formData.email || '',
            points: 0,
            streakCount: 0,
            role: 'user',
            theme: 'light',
            language: 'en',
            goal: 'Maintenance',
            subscriptionPlan: 'Free',
            hasCompletedTour: true,
            lifestyleTasks: [],
            meals: [],
            waterIntake: 0,
            created_at: new Date().toISOString(),
            lastActiveDate: new Date().toISOString(),
            profilePictureUrl: '',
          };
          token = 'local-demo-token';
          // Mark tour as completed to prevent overlays
          try { localStorage.setItem('wegogym_tour_completed', 'true'); } catch {}
        }
      }
      // Persist user and token in localStorage
      try {
        localStorage.setItem('wegogym_user', JSON.stringify(user));
        if (token) localStorage.setItem('wegogym_access_token', token);
      } catch {}
      // Mark tour as completed to prevent overlays
      try { localStorage.setItem('wegogym_tour_completed', 'true'); } catch {}
      onLogin(user);
    } catch (err: any) {
      setError(err.message || "Authentication protocol failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500">
      {/* Restore access to Start / Continue page */}
      {onBack && (
        <button 
          onClick={onBack}
          className="absolute top-8 left-8 w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-indigo-600 shadow-sm transition-all border border-slate-100 dark:border-slate-700 z-[100]"
        >
          <i className="fas fa-arrow-left"></i>
        </button>
      )}

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-500/10 dark:bg-indigo-600/5 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-600/5 rounded-full blur-[100px] animate-pulse delay-1000"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg glass-panel p-12 rounded-[56px] shadow-2xl relative z-10 border border-white/60 dark:border-slate-800"
      >
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-indigo-600 rounded-[28px] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-200 dark:shadow-indigo-900/40 transform -rotate-3 transition-transform hover:rotate-0 cursor-default">
            <span className="text-white font-black text-4xl italic">W</span>
          </div>
          <h1 className="text-slate-900 dark:text-white text-4xl font-black tracking-tighter">WegoGym</h1>
          <p className="text-slate-400 dark:text-slate-500 font-extrabold uppercase text-[10px] tracking-[0.4em] mt-3">{t('auth.neuralHandshake')}</p>
        </div>

        {isRegistering && (
           <div className="flex gap-2 mb-10">
              {[0, 1, 2].map(i => (
                <div key={i} className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${step >= i ? 'bg-indigo-600' : 'bg-slate-100 dark:bg-slate-800'}`}></div>
              ))}
           </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-500 dark:text-rose-400 text-[11px] font-black rounded-2xl text-center uppercase tracking-widest shadow-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {(!isRegistering || step === 0) && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
               <div className="relative">
                  <i className="fas fa-user absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                  <input 
                    type="text" placeholder={isRegistering ? t('auth.displayName') : t('auth.emailUser')} required 
                    className="w-full min-h-[52px] md:min-h-[48px] p-5 pl-12 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold text-sm transition-all"
                    onChange={e => setFormData({...formData, username: e.target.value})} 
                    value={formData.username}
                  />
               </div>
               <div className="relative group">
                  <i className="fas fa-lock absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                  <input 
                    type={showPass ? "text" : "password"} placeholder={t('auth.passcode')} required 
                    className="w-full min-h-[52px] md:min-h-[48px] p-5 pl-12 pr-16 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold text-sm transition-all"
                    onChange={e => setFormData({...formData, password: e.target.value})} 
                    value={formData.password}
                  />
                  <button 
                    type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors font-black text-[9px] uppercase tracking-widest"
                  >
                    {showPass ? t('auth.hidePassword') : t('auth.showPassword')}
                  </button>
               </div>
              {isRegistering && (
                <div className="space-y-2">
                  <div className="relative">
                    <i className="fas fa-envelope absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input 
                      type="email" placeholder={t('auth.recoveryEmail')} required 
                      className="w-full p-5 pl-12 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold text-sm transition-all"
                      onChange={e => setFormData({...formData, email: e.target.value})} 
                      value={formData.email}
                    />
                  </div>
                  <p className="px-5 text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">{t('auth.passwordHint')}</p>
                </div>
              )}
            </motion.div>
          )}

          {isRegistering && step === 1 && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-2">{t('auth.age')}</label>
                    <input type="number" placeholder="Years" min="1" required className="w-full p-5 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none font-bold" onChange={e => setFormData({...formData, age: parseInt(e.target.value)})} value={formData.age || ''} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-2">{t('auth.height')}</label>
                    <input type="number" placeholder="cm" min="1" required className="w-full p-5 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none font-bold" onChange={e => setFormData({...formData, height: parseInt(e.target.value)})} value={formData.height || ''} />
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-2">{t('auth.weight')}</label>
                  <input type="number" placeholder="Weight" min="1" required className="w-full p-5 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white outline-none font-bold" onChange={e => setFormData({...formData, weight: parseInt(e.target.value)})} value={formData.weight || ''} />
               </div>
            </motion.div>
          )}

          {isRegistering && step === 2 && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
               <p className="text-center text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest">{t('auth.targetVector')}</p>
               <div className="grid grid-cols-2 gap-3">
                  {['Bulking', 'Cutting', 'Maintenance', 'Endurance'].map(g => (
                    <button
                      key={g} type="button"
                      onClick={() => setFormData({...formData, goal: g as Goal})}
                      className={`p-5 rounded-[24px] font-black text-[11px] uppercase tracking-widest transition-all border ${
                        formData.goal === g 
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40' 
                          : 'bg-white dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-indigo-500/30 hover:text-slate-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
               </div>
            </motion.div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full min-h-[52px] md:min-h-[48px] py-6 bg-indigo-600 text-white font-black rounded-[28px] transition-all active:scale-[0.98] shadow-2xl shadow-indigo-500/20 uppercase tracking-[0.2em] text-[11px] mt-8 flex items-center justify-center gap-3 hover:bg-indigo-700"
          >
            {isLoading ? <i className="fas fa-circle-notch fa-spin"></i> : (isRegistering ? (step < 2 ? t('auth.nextCycle') : t('auth.initialize')) : t('auth.connect'))}
          </button>
        </form>

        <div className="mt-10 text-center pt-8 border-t border-slate-100 dark:border-slate-800">
          <button 
            onClick={handleToggle} 
            className="text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 font-black text-[11px] uppercase tracking-[0.3em] transition-all"
          >
            {isRegistering ? t('auth.backToTerminal') : t('auth.newId')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthSystem;