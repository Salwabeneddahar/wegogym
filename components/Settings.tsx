
import React, { useState, useRef, useEffect } from 'react';
import { User, AppView, Theme, Language } from '../types';
import { apiService } from '../services/apiService';
import { authService } from '../services/authService';
import { notificationService } from '../services/notificationService';
import { useTranslation } from '../App';
import { motion, AnimatePresence } from 'framer-motion';

interface SettingsProps {
  user: User;
  onUpdateUser: (u: User) => void;
  onNavigate: (view: AppView) => void;
}

type ModalType = 'PASSWORD' | 'EMAIL' | null;

/**
 * Component for selecting notification sounds
 */
const RingtoneSelector: React.FC<{ user: User; onUpdate: (u: User) => void }> = ({ user, onUpdate }) => {
  const { t } = useTranslation();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const presets = [
    { id: 'default', label: t('settings.soundPresets.default') },
    { id: 'zen', label: t('settings.soundPresets.zen') },
    { id: 'cyber', label: t('settings.soundPresets.cyber') },
    { id: 'nature', label: t('settings.soundPresets.nature') },
  ];

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  const handlePlay = (id: string) => {
    if (playingId === id) {
      stopAudio();
      return;
    }

    stopAudio();
    const tempUser = { ...user, alarmSoundId: id };
    const src = notificationService.getAudioSource(tempUser);
    
    const audio = new Audio(src);
    audio.play();
    audio.onended = () => setPlayingId(null);
    audioRef.current = audio;
    setPlayingId(id);
  };

  const selectSound = async (id: string) => {
    const updatedUser = await apiService.updateProfile(user.id, { alarmSoundId: id });
    onUpdate(updatedUser);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'];
    if (!validTypes.includes(file.type)) {
      setError(t('settings.invalidFormat'));
      return;
    }

    // Validate size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError(t('settings.fileTooLarge'));
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      const updatedUser = await apiService.updateProfile(user.id, { 
        alarmSoundId: 'custom',
        customAlarmData: base64
      });
      onUpdate(updatedUser);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-xl text-[10px] font-bold text-rose-500 uppercase tracking-widest text-center animate-pulse">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2">
        {presets.map((p) => (
          <div 
            key={p.id}
            className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
              user.alarmSoundId === p.id 
                ? 'bg-indigo-50/50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800 shadow-sm' 
                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}
          >
            <button 
              onClick={() => selectSound(p.id)}
              className="flex-1 flex items-center gap-4 text-left group"
            >
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${user.alarmSoundId === p.id ? 'border-indigo-600 bg-indigo-600' : 'border-slate-200 dark:border-slate-700'}`}>
                {user.alarmSoundId === p.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
              <span className={`text-[11px] font-black uppercase tracking-widest ${user.alarmSoundId === p.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>
                {p.label}
              </span>
            </button>

            <button 
              onClick={() => handlePlay(p.id)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${playingId === p.id ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-indigo-600'}`}
              title={t('settings.playPreview')}
            >
              <i className={`fas ${playingId === p.id ? 'fa-stop' : 'fa-play'} text-xs`}></i>
            </button>
          </div>
        ))}

        {/* Custom Sound Slot */}
        <div 
          className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
            user.alarmSoundId === 'custom' 
              ? 'bg-amber-50/50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 shadow-sm' 
              : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
          }`}
        >
          <div className="flex-1 flex items-center gap-4 text-left group">
            <button 
              onClick={() => user.customAlarmData && selectSound('custom')}
              disabled={!user.customAlarmData}
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${user.alarmSoundId === 'custom' ? 'border-amber-600 bg-amber-600' : 'border-slate-200 dark:border-slate-700 disabled:opacity-20'}`}
            >
              {user.alarmSoundId === 'custom' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
            </button>
            <div className="flex flex-col">
              <span className={`text-[11px] font-black uppercase tracking-widest ${user.alarmSoundId === 'custom' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}`}>
                {t('settings.soundPresets.custom')}
              </span>
              {!user.customAlarmData && <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Awaiting upload...</span>}
            </div>
          </div>

          <div className="flex gap-2">
            {user.customAlarmData && (
              <button 
                onClick={() => handlePlay('custom')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${playingId === 'custom' ? 'bg-amber-600 text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-amber-600'}`}
              >
                <i className={`fas ${playingId === 'custom' ? 'fa-stop' : 'fa-play'} text-xs`}></i>
              </button>
            )}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center hover:scale-105 transition-all shadow-md"
              title={t('settings.uploadSound')}
            >
              <i className="fas fa-upload text-xs"></i>
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
        </div>
      </div>
    </div>
  );
};

/**
 * Helper component for settings rows
 */
const SettingRow = ({ icon, label, description, children, onClick }: any) => (
  <div 
    className={`p-8 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all group ${onClick ? 'cursor-pointer' : ''}`}
    onClick={onClick}
  >
    <div className="flex items-center gap-6">
      <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors border border-slate-50 dark:border-slate-700">
        <i className={`fas ${icon} text-lg`}></i>
      </div>
      <div>
        <h4 className="font-black text-slate-900 dark:text-white tracking-tight">{label}</h4>
        <p className="text-[11px] font-medium text-slate-400">{description}</p>
      </div>
    </div>
    <div>{children}</div>
  </div>
);

/**
 * Component for settings section headers
 * Fixed TS error by using any for props as nested components sometimes lose children context
 */
const SectionTitle = ({ children }: any) => (
  <div className="p-8 bg-slate-50/50 dark:bg-slate-900/20">
    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">{children}</h3>
  </div>
);

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser, onNavigate }) => {
  const { t, setLang } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const [passData, setPassData] = useState({ current: '', new: '', confirm: '' });
  const [emailData, setEmailData] = useState({ newEmail: '', password: '' });
  const [showPass, setShowPass] = useState(false);

  const triggerFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passData.new !== passData.confirm) {
      triggerFeedback('error', t('settings.passwordMismatch'));
      return;
    }

    setIsLoading(true);
    try {
      const updated = await authService.updatePassword(user, passData.current, passData.new);
      onUpdateUser(updated);
      triggerFeedback('success', t('settings.updateSuccess'));
      setActiveModal(null);
      setPassData({ current: '', new: '', confirm: '' });
    } catch (err: any) {
      const msg = err.message === 'INVALID_CREDENTIALS' ? t('settings.invalidCredentials') : 
                  err.message === 'WEAK_PASSWORD' ? t('settings.weakPassword') : t('common.error');
      triggerFeedback('error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const updated = await authService.updateEmail(user, emailData.newEmail, emailData.password);
      onUpdateUser(updated);
      triggerFeedback('success', t('settings.updateSuccess'));
      setActiveModal(null);
      setEmailData({ newEmail: '', password: '' });
    } catch (err: any) {
      const msg = err.message === 'INVALID_CREDENTIALS' ? t('settings.invalidCredentials') : t('common.error');
      triggerFeedback('error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTheme = async (newTheme: Theme) => {
    setIsLoading(true);
    try {
      const updatedUser = await apiService.updateProfile(user.id, { theme: newTheme });
      onUpdateUser(updatedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const changeLanguage = async (newLang: Language) => {
    setIsLoading(true);
    try {
      const updatedUser = await apiService.updateProfile(user.id, { language: newLang });
      setLang(newLang);
      onUpdateUser(updatedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirm("DANGER: This action permanently purges your bio-signature from WegoGym. This is irreversible. Proceed?")) {
      setIsLoading(true);
      try {
        await apiService.deleteAccount(user.id);
        window.dispatchEvent(new CustomEvent('logout'));
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-right-6 duration-700 pb-20">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => onNavigate(AppView.PROFILE)} className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-indigo-600 shadow-sm transition-all border border-slate-100 dark:border-slate-700">
          <i className="fas fa-arrow-left"></i>
        </button>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{t('settings.title')}</h2>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`mb-6 p-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] text-center border ${
              feedback.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'
            }`}
          >
            {feedback.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-panel rounded-[48px] shadow-sm overflow-hidden divide-y divide-slate-50 dark:divide-slate-800">
        {/* Interface Section */}
        <SectionTitle>{t('settings.interface')}</SectionTitle>

        <SettingRow 
          icon="fa-language" 
          label={t('settings.language')} 
          description={t('settings.selectLang')}
        >
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl">
            {(['en', 'ru', 'zh'] as Language[]).map(l => (
              <button 
                key={l}
                onClick={() => changeLanguage(l)}
                className={`px-5 py-2 rounded-xl font-black text-[10px] uppercase transition-all ${user.language === l ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </SettingRow>

        <SettingRow 
          icon="fa-palette" 
          label={t('settings.theme')} 
          description={t('settings.themeDesc')}
        >
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl">
            <button 
              onClick={() => toggleTheme('light')}
              className={`px-6 py-2 rounded-xl font-black text-[10px] uppercase transition-all ${user.theme === 'light' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              {t('settings.light')}
            </button>
            <button 
              onClick={() => toggleTheme('dark')}
              className={`px-6 py-2 rounded-xl font-black text-[10px] uppercase transition-all ${user.theme === 'dark' ? 'bg-slate-800 text-indigo-400 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {t('settings.dark')}
            </button>
          </div>
        </SettingRow>

        {/* New Alarm Notification Section */}
        <SectionTitle>{t('settings.alerts')}</SectionTitle>
        
        <div className="p-8">
           <div className="flex items-center gap-6 mb-6">
              <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-50 dark:border-slate-700">
                <i className="fas fa-bell text-lg"></i>
              </div>
              <div>
                <h4 className="font-black text-slate-900 dark:text-white tracking-tight">{t('settings.alarmSound')}</h4>
                <p className="text-[11px] font-medium text-slate-400">{t('settings.alarmSoundDesc')}</p>
              </div>
           </div>
           
           <RingtoneSelector user={user} onUpdate={onUpdateUser} />
        </div>

        {/* Security Section */}
        <SectionTitle>{t('settings.passcodeKey')}</SectionTitle>

        <SettingRow 
          icon="fa-envelope" 
          label={t('settings.changeEmail')} 
          description={t('settings.changeEmailDesc')}
          onClick={() => setActiveModal('EMAIL')}
        >
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-2 rounded-xl border border-indigo-100/50">{user.email}</p>
        </SettingRow>

        <SettingRow 
          icon="fa-shield-halved" 
          label={t('settings.changePassword')} 
          description={t('settings.changePasswordDesc')}
          onClick={() => setActiveModal('PASSWORD')}
        >
          <button className="px-6 py-2.5 bg-slate-900 dark:bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all">
            {t('common.update')}
          </button>
        </SettingRow>

        {/* Destructive Section */}
        <div className="p-10 bg-rose-50/30 dark:bg-rose-900/5">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-black text-rose-600 tracking-tight">{t('settings.deleteAccount')}</h4>
              <p className="text-[11px] font-medium text-rose-400 max-w-xs mt-1">{t('settings.deleteDesc')}</p>
            </div>
            <button onClick={handleDeleteAccount} className="px-8 py-3 bg-rose-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-600 transition-all shadow-lg">{t('common.purge')}</button>
          </div>
        </div>
      </div>

      {/* Security Modals */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
              onClick={() => setActiveModal(null)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 p-10 rounded-[48px] shadow-2xl relative z-10 border border-slate-100 dark:border-slate-800"
            >
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">
                  {activeModal === 'PASSWORD' ? t('settings.changePassword') : t('settings.changeEmail')}
                </h3>
                <button onClick={() => setActiveModal(null)} className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-500 transition-all">
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {activeModal === 'PASSWORD' ? (
                <form onSubmit={handlePasswordUpdate} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.currentPassword')}</label>
                    <input 
                      type="password" required
                      className="w-full min-h-[52px] md:min-h-[48px] p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      value={passData.current} onChange={e => setPassData({...passData, current: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.newPassword')}</label>
                    <input 
                      type={showPass ? "text" : "password"} required
                      className="w-full min-h-[52px] md:min-h-[48px] p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      value={passData.new} onChange={e => setPassData({...passData, new: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.confirmPassword')}</label>
                    <input 
                      type={showPass ? "text" : "password"} required
                      className="w-full min-h-[52px] md:min-h-[48px] p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      value={passData.confirm} onChange={e => setPassData({...passData, confirm: e.target.value})}
                    />
                  </div>
                  <button 
                    type="button" onClick={() => setShowPass(!showPass)}
                    className="text-[9px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 px-2"
                  >
                    <i className={`fas ${showPass ? 'fa-eye-slash' : 'fa-eye'}`}></i> {showPass ? t('auth.hidePassword') : t('auth.showPassword')}
                  </button>
                  <button 
                    type="submit" disabled={isLoading || !passData.new}
                    className="w-full min-h-[52px] md:min-h-[48px] py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100/50 uppercase tracking-widest text-[10px] hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 mt-6"
                  >
                    {isLoading ? <i className="fas fa-circle-notch fa-spin"></i> : t('common.save')}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailUpdate} className="space-y-4">
                   <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.currentEmail')}</label>
                    <p className="w-full p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-bold text-slate-400 dark:text-slate-500">{user.email}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.newEmail')}</label>
                    <input 
                      type="email" required
                      className="w-full min-h-[52px] md:min-h-[48px] p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      value={emailData.newEmail} onChange={e => setEmailData({...emailData, newEmail: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('settings.currentPassword')}</label>
                    <input 
                      type="password" required
                      className="w-full min-h-[52px] md:min-h-[48px] p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      value={emailData.password} onChange={e => setEmailData({...emailData, password: e.target.value})}
                    />
                  </div>
                  <button 
                    type="submit" disabled={isLoading || !emailData.newEmail}
                    className="w-full min-h-[52px] md:min-h-[48px] py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100/50 uppercase tracking-widest text-[10px] hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 mt-6"
                  >
                    {isLoading ? <i className="fas fa-circle-notch fa-spin"></i> : t('common.save')}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      <p className="text-center mt-12 text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">WegoGym OS v5.0.0-PRIME</p>
    </div>
  );
};

export default Settings;
