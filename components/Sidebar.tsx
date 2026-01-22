import React from 'react';
import { AppView } from '../types';
import { useTranslation } from '../App';

interface SidebarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, isOpen, onClose }) => {
  const { t } = useTranslation();

  const handleLogoClick = () => {
    if (currentView === AppView.DASHBOARD) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onViewChange(AppView.DASHBOARD);
    }
    onClose();
  };

  const navItems = [
    { id: AppView.DASHBOARD, icon: 'fa-house', label: t('nav.overview'), tourId: 'nav-dashboard' },
    { id: AppView.LIFESTYLE_TODO, icon: 'fa-check-double', label: t('nav.protocols'), tourId: 'nav-protocols' },
    { id: AppView.COMMUNITY, icon: 'fa-users-viewfinder', label: t('nav.community'), tourId: 'nav-community' },
    { id: AppView.LIBRARY, icon: 'fa-vault', label: t('nav.vault'), tourId: 'nav-vault' },
    { id: AppView.WORKOUT, icon: 'fa-eye', label: t('nav.engine'), tourId: 'nav-engine' },
    { id: AppView.NUTRITION, icon: 'fa-bowl-food', label: t('nav.nutrition'), tourId: 'nav-nutrition' },
    { id: AppView.ANALYTICS, icon: 'fa-chart-area', label: t('nav.analytics'), tourId: 'nav-analytics' },
    { id: AppView.VOICE_ASSISTANT, icon: 'fa-satellite-dish', label: t('nav.voice'), tourId: 'nav-voice' },
    { id: AppView.SUBSCRIBE, icon: 'fa-star', label: t('nav.subscribe'), premium: true, tourId: 'nav-subscribe' },
  ];

  return (
    <aside className={`
      w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl h-screen fixed left-0 top-0 flex flex-col p-8 border-r border-slate-200/60 dark:border-slate-800 z-[100] transition-transform duration-300
      ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}>
      <div className="flex items-center justify-between mb-14 px-2">
        <button 
          onClick={handleLogoClick}
          className="flex items-center gap-4 group hover:opacity-80 transition-all text-left outline-none"
        >
          <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200 group-hover:scale-110 transition-transform">
            <i className="fas fa-microchip text-lg"></i>
          </div>
          <h1 className="text-slate-900 dark:text-white font-extrabold text-xl tracking-tight">WegoGym</h1>
        </button>
        <button 
          onClick={onClose}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar pb-10">
        {navItems.map((item) => (
          <button
            id={item.tourId}
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all duration-300 group outline-none ${
              currentView === item.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-[1.02]'
                : 'text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white hover:translate-x-1.5 active:scale-95'
            }`}
          >
            <i className={`fas ${item.icon} text-lg w-6 flex justify-center transition-transform group-hover:scale-110 ${item.premium && currentView !== item.id ? 'text-amber-500' : ''}`}></i>
            <span className="font-semibold text-[15px]">{item.label}</span>
          </button>
        ))}
      </nav>
      
      {/* Footer Branding */}
      <div className="pt-8 border-t border-slate-100 dark:border-slate-800">
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-600 text-center"></p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;