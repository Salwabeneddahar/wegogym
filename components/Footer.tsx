
import React from 'react';
import { AppView, User } from '../types';
import { useTranslation } from '../App';

interface FooterProps {
  user: User | null;
  isAdmin: boolean;
  onNavigate: (view: AppView) => void;
}

const Footer: React.FC<FooterProps> = ({ user, isAdmin, onNavigate }) => {
  const { t, lang } = useTranslation();
  const currentYear = new Date().getFullYear();

  const footerCopyright = t('footer.copyright').replace('{year}', currentYear.toString());

  return (
    <footer className="mt-auto py-6 px-6 border-t border-slate-200/60 dark:border-slate-800 bg-white/40 dark:bg-slate-950/40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Left: Branding & Legal */}
        <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-indigo-600 rounded flex items-center justify-center text-white">
              <i className="fas fa-microchip text-[10px]"></i>
            </div>
            <span className="text-xs font-black text-slate-900 dark:text-white tracking-tight">WEGOGYM</span>
          </div>
          <span className="hidden md:inline text-slate-300 dark:text-slate-800">|</span>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {footerCopyright}
          </p>
        </div>

        {/* Center: Utility Navigation */}
        <nav className="flex flex-wrap justify-center gap-6 text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 dark:text-slate-500">
          <button onClick={() => onNavigate(AppView.SETTINGS)} className="hover:text-indigo-600 transition-colors">{t('settings.title')}</button>
          <button onClick={() => onNavigate(AppView.SUBSCRIBE)} className="hover:text-indigo-600 transition-colors">{t('nav.subscribe')}</button>
          <button onClick={() => onNavigate(AppView.CONTACT)} className="hover:text-indigo-600 transition-colors">{t('footer.support')}</button>
          {isAdmin && (
            <button onClick={() => onNavigate(AppView.ADMIN_DASHBOARD)} className="text-amber-500 hover:text-amber-600 transition-colors">{t('nav.admin')}</button>
          )}
          <span className="text-slate-200 dark:text-slate-800">|</span>
          <a href="mailto:support@wegogym.ai" className="hover:text-indigo-600 transition-colors lowercase tracking-normal font-semibold">support@wegogym.ai</a>
        </nav>

        {/* Right: System Status (Read-only) */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 text-[9px] font-black uppercase text-slate-300 dark:text-slate-700">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 dark:text-slate-500">{t('footer.language')}:</span>
              <span className="text-slate-900 dark:text-slate-400">{lang.toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 dark:text-slate-500">{t('footer.theme')}:</span>
              <span className="text-slate-900 dark:text-slate-400 capitalize">{user?.theme || 'LIGHT'}</span>
            </div>
            <span className="hidden lg:inline">{t('footer.version')}</span>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-500/80 uppercase tracking-widest">{t('footer.status')}</span>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
