import React, { useState, useEffect, useMemo, useCallback, useRef, createContext, useContext } from 'react';
import { AppView, User, LifestyleTask, Theme, Language, SystemSettings, SystemSetting } from './types';
import Sidebar from './components/Sidebar';
import WorkoutEngine from './components/WorkoutEngine';
import NutritionSuite from './components/NutritionSuite';
import AuthSystem from './components/AuthSystem';
import Library from './components/Library';
import Analytics from './components/Analytics';
import Profile from './components/Profile';
import Settings from './components/Settings';
import VoiceAssistant from './components/VoiceAssistant';
import LifestyleToDo from './components/LifestyleToDo';
import ContactUs from './components/ContactUs';
import AdminLogin from './components/AdminLogin';
import AdminPanel from './components/AdminPanel';
import Subscribe from './components/Subscribe';
import Community from './components/Community';
import OnboardingTour from './components/OnboardingTour';
import Footer from './components/Footer';
import NotificationInbox from './components/NotificationInbox';
import { apiService } from './services/apiService';
import { adminAuthService } from './services/adminAuthService';
import { adminSessionService } from './services/adminSessionService';
import { notificationSchedulerService } from './services/notificationSchedulerService';
import { notificationService } from './services/notificationService';
import { timeWatcherService } from './services/timeWatcherService';
import { platformStatusService, PlatformStatus } from './services/platformStatusService';
import { localDataStore } from './services/localDataStore';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './i18n';
import i18nInstance, { persistLanguage } from './i18n';
import { I18nextProvider, useTranslation as useI18NextTranslation } from 'react-i18next';

// i18n Context
interface I18nContextType {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k
});

export const useTranslation = () => useContext(I18nContext);

const LandingPage: React.FC<{ onStart: () => void; onLogin: () => void; onAdmin: () => void; onNavigate: (v: AppView) => void }> = ({ onStart, onLogin, onAdmin, onNavigate }) => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-1000">
        <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-600 rounded-[28px] md:rounded-[32px] flex items-center justify-center text-white text-3xl md:text-4xl mb-8 shadow-2xl shadow-indigo-200">
          <i className="fas fa-microchip"></i>
        </div>
        <h1 className="text-5xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter mb-4">WegoGym</h1>
        <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-lg mb-12 font-medium px-4">{t('auth.tagline')}</p>
        <div className="flex flex-col gap-4 w-full max-w-xs">
          <button onClick={onStart} className="py-4 md:py-5 bg-indigo-600 text-white rounded-[20px] md:rounded-[24px] font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100 hover:scale-105 transition-all">{t('common.continue')}</button>
          <button onClick={onLogin} className="py-4 md:py-5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-[20px] md:rounded-[24px] font-black uppercase tracking-widest text-xs shadow-sm border border-slate-100 dark:border-slate-700 hover:bg-slate-50 transition-all">{t('auth.connect')}</button>
        </div>
        
        <button 
          onClick={onAdmin}
          className="mt-12 text-[10px] font-black text-slate-300 uppercase tracking-widest hover:text-indigo-600 transition-colors"
        >
          {t('admin.hub')}
        </button>
      </div>
      <Footer user={null} isAdmin={false} onNavigate={onNavigate} />
    </div>
  );
};

const OnboardingSlides: React.FC<{ onComplete: () => void; onNavigate: (v: AppView) => void }> = ({ onComplete, onNavigate }) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  
  const slides = [
    { icon: 'fa-brain', title: t('onboarding.slides.s1_title'), desc: t('onboarding.slides.s1_desc') },
    { icon: 'fa-camera', title: t('onboarding.slides.s2_title'), desc: t('onboarding.slides.s2_desc') },
    { icon: 'fa-bolt', title: t('onboarding.slides.s3_title'), desc: t('onboarding.slides.s3_desc') }
  ];

  const next = () => step < slides.length - 1 ? setStep(s => s + 1) : onComplete();

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Restore access to Start / Continue page */}
      <button 
        onClick={() => onNavigate(AppView.LANDING)}
        className="absolute top-8 left-8 w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-indigo-600 shadow-sm transition-all border border-slate-100 dark:border-slate-700 z-[100]"
      >
        <i className="fas fa-arrow-left"></i>
      </button>

      <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 max-w-2xl mx-auto text-center">
        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mb-12 md:20 overflow-hidden">
          <div className="h-full bg-indigo-600 transition-all duration-500" style={{ width: `${((step + 1) / slides.length) * 100}%` }}></div>
        </div>
        <div key={step} className="animate-in slide-in-from-right-12 fade-in duration-500 flex flex-col items-center">
          <div className="w-24 h-24 md:w-32 md:h-32 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-full flex items-center justify-center text-4xl md:text-5xl mb-8 md:12">
            <i className="fas fa-dna"></i>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-6 tracking-tight px-4">{slides[step].title}</h2>
          <p className="text-base md:text-lg text-slate-500 dark:text-slate-400 mb-12 md:16 leading-relaxed px-4">{slides[step].desc}</p>
        </div>
        <button onClick={next} className="px-12 md:px-16 py-4 md:py-5 bg-slate-900 dark:bg-indigo-600 text-white rounded-[20px] md:rounded-[28px] font-black uppercase tracking-widest text-xs shadow-2xl transition-all active:scale-95">
          {step === slides.length - 1 ? t('common.finish') : t('common.continue')}
        </button>
      </div>
      <Footer user={null} isAdmin={false} onNavigate={onNavigate} />
    </div>
  );
};

const Header: React.FC<{ user: User; onNavigate: (v: AppView) => void; isSyncing: boolean; onToggleSidebar: () => void; onUpdateUser: (u: User) => void }> = ({ user, onNavigate, isSyncing, onToggleSidebar, onUpdateUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { t, lang } = useTranslation();

  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, []);

  useEffect(() => {
    // --- Live Sync: subscribe to localDataStore changes ---
    let unsubscribe = () => {};
    if (typeof window !== 'undefined' && localDataStore.subscribe) {
      unsubscribe = localDataStore.subscribe((type, payload) => {
        if (type === 'users') {
          // If current user was updated by admin, update state
          const current = localStorage.getItem('wegogym_user');
          if (current) {
            try {
              const parsed = JSON.parse(current);
              const updated = localDataStore.getUserById(parsed.id);
              if (updated) onUpdateUser(updated);
            } catch {}
          }
        }
      });
    }
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  return (
    <header className="mb-8 md:mb-14 flex justify-between items-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl p-4 md:p-6 rounded-[24px] md:rounded-[36px] sticky top-4 md:top-8 z-[110] border border-white/60 dark:border-slate-800 shadow-xl shadow-slate-100/50 dark:shadow-none">
      <div className="flex items-center gap-2 md:gap-4">
        <button 
          onClick={onToggleSidebar}
          className="lg:hidden w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 shadow-sm border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95"
        >
          <i className="fas fa-bars text-lg"></i>
        </button>
        <div className="flex items-center gap-2 px-3 md:px-6 py-2 md:py-2.5 bg-slate-900 dark:bg-indigo-600 rounded-xl md:rounded-2xl text-white font-extrabold text-[8px] md:text-[10px] uppercase tracking-[0.1em] md:tracking-[0.2em]">
          <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-indigo-400 animate-spin' : 'bg-emerald-400'}`}></span>
          <span className="hidden sm:inline">{isSyncing ? t('common.loading') : t('common.status')}</span>
          <span className="sm:hidden">{isSyncing ? t('common.loading') : t('common.status')}</span>
        </div>
      </div>
      
      <div className="relative" ref={dropdownRef}>
        <div onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-3 md:gap-5 cursor-pointer group">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">{user.username}</p>
            <div className="flex items-center justify-end gap-1">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{t(`profile.goal.${user.goal}`)}</p>
              <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${
                user.subscriptionPlan === 'Free' ? 'bg-slate-100 text-slate-400' : 
                user.subscriptionPlan === 'Pro' ? 'bg-indigo-100 text-indigo-600' : 'bg-amber-100 text-amber-600'
              }`}>
                {user.subscriptionPlan}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl border-2 border-white dark:border-slate-800 p-0.5 hover:shadow-lg transition-all overflow-hidden bg-slate-100 flex items-center justify-center">
            {user.profilePictureUrl ? (
               <img src={user.profilePictureUrl} className="w-full h-full rounded-[10px] md:rounded-[14px] object-cover" alt="Profile" />
            ) : (
               <i className="fas fa-circle-user text-slate-300 text-xl md:text-2xl"></i>
            )}
          </div>
        </div>

        {isOpen && (
          <div className="absolute right-0 mt-4 w-56 md:w-64 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-[24px] md:rounded-[32px] shadow-2xl p-3 md:p-4 flex flex-col gap-1 md:gap-2 z-[200] animate-in slide-in-from-top-4 duration-300">
            <button onClick={() => {onNavigate(AppView.PROFILE); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-slate-600 dark:text-slate-300 font-bold text-sm">
              <i className="fas fa-user-circle w-6"></i> {t('profile.editProfile')}
            </button>
            <button onClick={() => {onNavigate(AppView.NOTIFICATIONS_CENTER); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-slate-600 dark:text-slate-300 font-bold text-sm">
              <i className="fas fa-bell w-6"></i> {t('nav.inbox')}
            </button>
            <button onClick={() => {onNavigate(AppView.SUBSCRIBE); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-slate-600 dark:text-slate-300 font-bold text-sm">
              <i className="fas fa-star w-6 text-amber-500"></i> {t('nav.subscribe')}
            </button>
            <button onClick={() => {onNavigate(AppView.SETTINGS); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-slate-600 dark:text-slate-300 font-bold text-sm">
              <i className="fas fa-cog w-6"></i> {t('settings.title')}
            </button>
            <button onClick={() => {onNavigate(AppView.CONTACT); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-slate-600 dark:text-slate-300 font-bold text-sm">
              <i className="fas fa-envelope w-6"></i> {t('footer.support')}
            </button>
            <div className="h-px bg-slate-100 dark:bg-slate-700 my-2 mx-4"></div>
            <button onClick={() => {window.dispatchEvent(new CustomEvent('logout')); setIsOpen(false);}} className="flex items-center gap-4 p-3 md:p-4 rounded-xl md:rounded-2xl hover:bg-rose-50 text-rose-500 font-bold text-sm">
              <i className="fas fa-power-off w-6"></i> {t('auth.logout')}
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

const App: React.FC = () => {
  const { t: i18nT, i18n } = useI18NextTranslation();
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.LANDING);
  const [isSyncing, setIsSyncing] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');
  const [lang, setLang] = useState<Language>((i18nInstance.language as Language) || 'en');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ task: LifestyleTask } | null>(null);
  const [platformStatus, setPlatformStatus] = useState<PlatformStatus>(platformStatusService.getStatus());
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const changeLanguage = useCallback((next: Language) => {
    i18n.changeLanguage(next);
    setLang(next);
    persistLanguage(next);
    const font = next === 'zh' 
      ? '"Noto Sans SC", "PingFang SC", sans-serif' 
      : '"Inter", -apple-system, sans-serif';
    document.documentElement.style.setProperty('--app-font', font);
    document.documentElement.setAttribute('lang', next);
  }, [i18n]);

  useEffect(() => {
    const handler = (lng: string) => setLang((lng as Language) || 'en');
    i18n.on('languageChanged', handler);
    return () => i18n.off('languageChanged', handler);
  }, [i18n]);

  useEffect(() => {
    const font = lang === 'zh' 
      ? '"Noto Sans SC", "PingFang SC", sans-serif' 
      : '"Inter", -apple-system, sans-serif';
    document.documentElement.style.setProperty('--app-font', font);
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  const handleUpdateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
    setTheme(updatedUser.theme);
    changeLanguage(updatedUser.language || 'en');
  }, [changeLanguage]);

  const handleViewChange = useCallback((v: AppView) => {
    setCurrentView(v);
    setIsSidebarOpen(false);
  }, []);

  const completeTour = useCallback(() => {
    try { localStorage.setItem('wegogym_tour_completed', 'true'); } catch {}
    if (user) {
      handleUpdateUser({ ...user, hasCompletedTour: true });
    }
  }, [user, handleUpdateUser]);

  // Keep TimeWatcher synced whenever user tasks change
  useEffect(() => {
    if (user) {
      timeWatcherService.sync(
        user,
        handleUpdateUser,
        (task) => setToast({ task })
      );
    }
  }, [user, handleUpdateUser]);

  const fetchUserData = useCallback(async (loggedInUser: User) => {
    setIsSyncing(true);
    try {
      const lifestyleTasks = await apiService.getLifestyleTasks(loggedInUser.id);
      const syncedUser = { ...loggedInUser, lifestyleTasks };
      setUser(syncedUser);
      setTheme(loggedInUser.theme || 'light');
      changeLanguage(loggedInUser.language || 'en');
      return syncedUser;
    } catch (err) {
      console.error("Sync error:", err);
      return loggedInUser;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleLogin = async (loggedInUser: User) => {
    setUser(loggedInUser);
    changeLanguage(loggedInUser.language || 'en');
    // Persist user in localStorage
    try { localStorage.setItem('wegogym_user', JSON.stringify(loggedInUser)); } catch {}
    // Mark tour as completed to prevent overlays
    try { localStorage.setItem('wegogym_tour_completed', 'true'); } catch {}
    // Mark in-memory user state as completed
    if (!loggedInUser.hasCompletedTour) {
      loggedInUser.hasCompletedTour = true;
    }
    setIsBootstrapping(false);
    setCurrentView(AppView.DASHBOARD);
  };

  //test the backend connection 
useEffect(() => {
  fetch("http://localhost:5000/ping", {
    method: "POST",
  })
    .then(res => res.json())
    .then(data => {
      console.log("TEST RESPONSE:", data);
    })
    .catch(err => {
      console.error("ERROR:", err);
    });
}, []);
  useEffect(() => {
    // PLATFORM STATUS SYNC
    const handleStatusChange = (e: any) => {
      setPlatformStatus(e.detail);
    };
    window.addEventListener('platform_status_changed', handleStatusChange);

    // NOTIFICATION SCHEDULER INITIALIZATION (Additive)
    notificationSchedulerService.startScheduler();

    // SECURITY MONITORING: Initialize Session Watcher
    if (adminAuthService.isAuthenticated()) {
      setIsAdmin(true);
      setCurrentView(AppView.ADMIN_DASHBOARD);
      adminSessionService.startMonitoring();
    }

    const handleTerminate = (e: any) => {
      setIsAdmin(false);
      setCurrentView(AppView.LANDING);
      if (e.detail?.reason === 'INACTIVITY') {
        alert("Session timed out. Please sign in again.");
      }
    };

    window.addEventListener('admin_session_terminated' as any, handleTerminate);

    // Bootstrap session from localStorage first, then try server if token exists
    (async () => {
      let restoredUser: User | null = null;
      try {
        const userStr = localStorage.getItem('wegogym_user');
        if (userStr) {
          restoredUser = JSON.parse(userStr);
          setUser(restoredUser);
          setTheme(restoredUser.theme || 'light');
          changeLanguage(restoredUser.language || 'en');
          setCurrentView(AppView.DASHBOARD);
        }
        // If token exists, try to refresh from server (optional, fallback to local)
        const token = localStorage.getItem('wegogym_access_token');
        if (token) {
          const res = await fetch('http://localhost:5000/api/users/me', { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` } });
          if (res.ok) {
            const body = await res.json().catch(() => null);
            const serverUser = body?.user;
            if (serverUser) {
              await fetchUserData(serverUser);
              setCurrentView(AppView.DASHBOARD);
              // Update localStorage with latest user
              try { localStorage.setItem('wegogym_user', JSON.stringify(serverUser)); } catch {}
            }
          }
        }
      } catch (e) {
        console.warn('Session bootstrap failed', e);
      } finally {
        setIsBootstrapping(false);
      }
    })();
    const handleLogout = () => {
      timeWatcherService.stop();
      adminSessionService.stopMonitoring();
      notificationSchedulerService.stopScheduler();
      setUser(null);
      setIsAdmin(false);
      setCurrentView(AppView.LANDING);
      adminAuthService.logout();
      try {
        localStorage.removeItem('wegogym_user');
        localStorage.removeItem('wegogym_access_token');
      } catch {}
    };

    window.addEventListener('logout' as any, handleLogout);

    return () => {
      window.removeEventListener('platform_status_changed', handleStatusChange);
      window.removeEventListener('admin_session_terminated' as any, handleTerminate);
      window.removeEventListener('logout' as any, handleLogout);
    };
  }, []);
  // MAINTENANCE GUARD (Additive)
  const userIsAdmin = user && ['owner', 'super_admin', 'admin'].includes(user.role || 'user');
  const isMaintenanceMode = !platformStatus.isOnline;
  
  if (isBootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-t-indigo-600 border-gray-200 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg font-bold text-slate-700 dark:text-slate-300">{i18nT('common.restoringSession')}</p>
        </div>
      </div>
    );
  }

  if (isMaintenanceMode && !isAdmin && !userIsAdmin && currentView !== AppView.ADMIN_LOGIN && currentView !== AppView.LANDING && currentView !== AppView.AUTH) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-8 text-center selection:bg-indigo-500/30">
        <div className="max-w-xl space-y-8 animate-in zoom-in duration-700">
           <div className="w-24 h-24 bg-amber-500/10 rounded-[32px] flex items-center justify-center mx-auto shadow-2xl relative">
              <div className="absolute inset-0 bg-amber-500/5 rounded-[32px] animate-pulse"></div>
              <i className="fas fa-tools text-5xl text-amber-500"></i>
           </div>
           <div>
              <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter mb-4">{platformStatus.maintenanceTitle}</h1>
              <p className="text-slate-400 text-lg md:text-xl font-medium leading-relaxed">
                {platformStatus.maintenanceMessage}
              </p>
           </div>
           <div className="pt-8 border-t border-white/5">
              <button 
                onClick={() => setCurrentView(AppView.ADMIN_LOGIN)}
                className="text-slate-600 hover:text-indigo-400 font-black text-[10px] uppercase tracking-[0.4em] transition-colors"
              >
                {i18nT('admin.login')}
              </button>
           </div>
        </div>
      </div>
    );
  }

  return (
    <I18nextProvider i18n={i18nInstance}>
      <I18nContext.Provider value={{ lang, setLang: changeLanguage, t: i18nT }}>
      <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 relative`}>
        
        {/* Onboarding Tour Overlay */}
        {user && !user.hasCompletedTour && currentView === AppView.DASHBOARD &&
          localStorage.getItem('wegogym_tour_completed') !== 'true' && (
            <OnboardingTour onComplete={completeTour} />
        )}

        {/* In-App Neural Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div 
              initial={{ opacity: 0, y: -50, x: '-50%' }}
              animate={{ opacity: 1, y: 20, x: '-50%' }}
              exit={{ opacity: 0, y: -50, x: '-50%' }}
              className="fixed top-0 left-1/2 z-[300] w-[90%] max-w-md bg-slate-900 text-white p-6 rounded-[28px] border border-white/10 shadow-2xl flex items-center gap-6"
            >
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                <i className="fas fa-bolt text-lg"></i>
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Activity Reminder</p>
                <p className="font-black text-lg tracking-tight">{toast.task.text}</p>
                <p className="text-xs font-bold text-slate-400 mt-1">Scheduled for: {toast.task.time}</p>
              </div>
              <button 
                onClick={() => setToast(null)}
                className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all"
              >
                <i className="fas fa-times"></i>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {isAdmin ? (
          <AdminPanel 
            onLogout={() => {
              setIsAdmin(false);
              setCurrentView(AppView.LANDING);
              adminSessionService.stopMonitoring();
            }}
            onNavigate={handleViewChange}
          />
        ) : !user ? (
          <>
            {currentView === AppView.LANDING && <LandingPage onStart={() => setCurrentView(AppView.ONBOARDING)} onLogin={() => setCurrentView(AppView.AUTH)} onAdmin={() => setCurrentView(AppView.ADMIN_LOGIN)} onNavigate={handleViewChange} />}
            {currentView === AppView.ONBOARDING && <OnboardingSlides onComplete={() => setCurrentView(AppView.AUTH)} onNavigate={handleViewChange} />}
            {currentView === AppView.ADMIN_LOGIN && <AdminLogin onLogin={() => { 
              setIsAdmin(true); 
              setCurrentView(AppView.ADMIN_DASHBOARD); 
              adminSessionService.startMonitoring();
            }} onBack={() => setCurrentView(AppView.LANDING)} />}
            {currentView === AppView.AUTH && (
              <div className="flex flex-col min-h-screen">
                <div className="flex-1">
                  <AuthSystem onLogin={handleLogin} onBack={() => handleViewChange(AppView.LANDING)} />
                </div>
                <Footer user={null} isAdmin={false} onNavigate={handleViewChange} />
              </div>
            )}
          </>
        ) : (
          <div className="flex">
            <Sidebar 
              currentView={currentView} 
              onViewChange={handleViewChange} 
              isOpen={isSidebarOpen} 
              onClose={() => setIsSidebarOpen(false)} 
            />
            
            {isSidebarOpen && (
              <div 
                className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99]"
                onClick={() => setIsSidebarOpen(false)}
              ></div>
            )}

            <main className={`flex-1 transition-all duration-300 w-full p-0 relative overflow-x-hidden flex flex-col min-h-screen lg:pl-72`}>
              <div className="p-4 md:p-8 lg:p-12 flex-1">
                <Header 
                  user={user} 
                  onNavigate={handleViewChange} 
                  isSyncing={isSyncing} 
                  onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
                  onUpdateUser={handleUpdateUser}
                />

                <div className="relative z-10 max-w-7xl mx-auto page-transition">
                  {currentView === AppView.DASHBOARD && <Dashboard user={user} onUpdateUser={handleUpdateUser} />}
                  {currentView === AppView.LIFESTYLE_TODO && <LifestyleToDo user={user} onUpdateUser={handleUpdateUser} />}
                  {currentView === AppView.NUTRITION && <NutritionSuite user={user} onUpdateUser={handleUpdateUser} onNavigate={handleViewChange} />}
                  {currentView === AppView.WORKOUT && <WorkoutEngine user={user} onNavigate={handleViewChange} />}
                  {currentView === AppView.LIBRARY && <Library user={user} onUpdateUser={handleUpdateUser} />}
                  {currentView === AppView.ANALYTICS && <Analytics user={user} />}
                  {currentView === AppView.PROFILE && <Profile user={user} onUpdateUser={handleUpdateUser} onNavigate={handleViewChange} />}
                  {currentView === AppView.SETTINGS && <Settings user={user} onUpdateUser={handleUpdateUser} onNavigate={handleViewChange} />}
                  {currentView === AppView.VOICE_ASSISTANT && <VoiceAssistant user={user} onUpdateUser={handleUpdateUser} onNavigate={handleViewChange} />}
                  {currentView === AppView.CONTACT && <ContactUs />}
                  {currentView === AppView.SUBSCRIBE && <Subscribe user={user} onUpdateUser={handleUpdateUser} />}
                  {currentView === AppView.COMMUNITY && <Community user={user} />}
                  {currentView === AppView.NOTIFICATIONS_CENTER && <NotificationInbox user={user} />}
                </div>
              </div>
              
              <Footer user={user} isAdmin={isAdmin} onNavigate={handleViewChange} />
            </main>
          </div>
        )}
      </div>
      </I18nContext.Provider>
    </I18nextProvider>
  );
};

// Dashboard
const Dashboard: React.FC<{ user: User; onUpdateUser: (u: User) => void }> = ({ user, onUpdateUser }) => {
  const { t } = useTranslation();
  const today = new Date().toISOString().split('T')[0];
  const dailyCalories = useMemo(() => (user.meals || []).filter(m => m.date === today).reduce((sum, m) => sum + m.calories, 0), [user.meals, today]);
  const intensityGraphData = useMemo(() => {
    const map = new Map<string, number>();
    (user.meals || []).forEach(m => map.set(m.date, (map.get(m.date) || 0) + m.calories));
    return Array.from(map.entries()).map(([date, kcal]) => ({ name: date.split('-').slice(1).join('/'), kcal })).sort((a, b) => a.name.localeCompare(b.name));
  }, [user.meals]);

  return (
    <div className="space-y-6 md:space-y-10 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2 md:mb-3">{t('dashboard.title')}</h2>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium">{t('dashboard.subtitle')}</p>
        </div>
        <div className="glass-panel w-full md:w-auto px-6 md:px-8 py-4 md:py-5 rounded-[24px] md:rounded-[32px] flex items-center gap-4 md:gap-5 border border-slate-200/40 dark:border-slate-800">
          <div className="w-10 h-10 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-2xl flex items-center justify-center">
            <i className="fas fa-star text-lg"></i>
          </div>
          <div>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{t('dashboard.ranking')}</p>
            <p className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">{user.points || 0} <span className="text-xs opacity-40 uppercase">{t('common.points')}</span></p>
          </div>
        </div>
      </div>
      
      <div id="stat-cards" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard title={t('dashboard.consumption')} value={dailyCalories} unit={t('common.kcal')} icon="fa-utensils" />
        <StatCard title={t('dashboard.compliance')} value={(user.lifestyleTasks || []).filter(t => t.completed).length || 0} unit={`/ ${(user.lifestyleTasks || []).length || 0}`} icon="fa-check-double" />
        <StatCard title={t('dashboard.water')} value={(user.waterIntake / 1000).toFixed(1)} unit={t('common.liter')} icon="fa-droplet" />
        <StatCard title={t('common.streak')} value={user.streakCount} unit={t('common.days')} icon="fa-fire" />
      </div>

      <div className="glass-panel p-6 md:p-10 rounded-[32px] md:rounded-[48px] border border-slate-200/40 dark:border-slate-800 h-[350px] md:h-[450px]">
        <div className="flex justify-between items-center mb-8 md:12">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-lg md:text-xl tracking-tight">{t('dashboard.metabolic')}</h3>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mt-1">{t('dashboard.absorption')}</p>
          </div>
        </div>
        <div className="h-48 md:h-72 w-full">
          {intensityGraphData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={intensityGraphData}>
                <defs>
                  <linearGradient id="colorKcal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.3} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis hide />
                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)'}} />
                <Area type="monotone" dataKey="kcal" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorKcal)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
               <i className="fas fa-chart-line text-4xl md:text-5xl mb-4 md:6 opacity-20"></i>
               <p className="font-bold text-xs tracking-widest uppercase">{t('common.initializingStream')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, unit, icon }: any) => (
  <div className="glass-panel p-6 md:p-8 rounded-[24px] md:rounded-[40px] border border-slate-200/40 dark:border-slate-800 relative group">
    <div className="absolute top-6 md:top-8 right-6 md:right-8 w-10 h-10 md:w-12 md:h-12 bg-slate-50 dark:bg-slate-800 rounded-xl md:rounded-2xl flex items-center justify-center text-indigo-600">
      <i className={`fas ${icon}`}></i>
    </div>
    <p className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 md:mb-4">{title}</p>
    <div className="flex items-baseline gap-2">
      <span className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">{value}</span>
      <span className="text-xs md:sm font-semibold text-slate-400 uppercase">{unit}</span>
    </div>
  </div>
);

export default App;