
import React, { useState, useEffect } from 'react';
import { adminAuthService, DEMO_MODE } from '../services/adminAuthService';
import { demoAuthService } from '../services/demoAuthService';
import { motion } from 'framer-motion';

interface AdminLoginProps {
  onLogin: () => void;
  onBack: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ onLogin, onBack }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (DEMO_MODE) demoAuthService.init();
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await adminAuthService.login(email, password);
      onLogin();
    } catch (err: any) {
      setError(err.message || 'Access Denied: Administrative credentials rejected.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSync = (role: 'owner' | 'superadmin' | 'admin') => {
    setEmail(`${role}@demo.app`);
    setPassword(`${role}123`);
    setTimeout(() => handleSubmit(), 400);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-indigo-600/10 rounded-full blur-[200px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-slate-600/10 rounded-full blur-[150px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white/5 backdrop-blur-3xl p-10 md:p-12 rounded-[56px] border border-white/10 shadow-2xl relative z-10 transition-all text-center"
      >
        {DEMO_MODE && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-amber-500 text-black rounded-full text-[8px] font-black uppercase tracking-[0.4em] shadow-lg animate-pulse">
            Demo Mode Active
          </div>
        )}

        <div className="w-20 h-20 bg-indigo-600 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-indigo-500/20">
          <i className="fas fa-shield-halved text-white text-3xl"></i>
        </div>
        
        <h2 className="text-3xl font-black text-white tracking-tighter mb-2">Control Terminal</h2>
        <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.4em] mb-10">Administrative Node v5.0</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-black rounded-2xl text-center uppercase tracking-widest"
            >
              {error}
            </motion.div>
          )}

          <div className="relative group">
            <i className="fas fa-envelope absolute left-5 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-indigo-500 transition-colors"></i>
            <input 
              type="email" 
              placeholder="Admin ID" 
              className="w-full min-h-[52px] md:min-h-[48px] p-5 pl-14 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500/50 font-bold text-sm placeholder:text-slate-600 transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="relative group">
            <i className="fas fa-key absolute left-5 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-indigo-500 transition-colors"></i>
            <input 
              type="password" 
              placeholder="Security Protocol" 
              className="w-full min-h-[52px] md:min-h-[48px] p-5 pl-14 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500/50 font-bold text-sm placeholder:text-slate-600 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="pt-4 space-y-3">
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full min-h-[52px] md:min-h-[48px] py-6 bg-white text-slate-900 font-black rounded-[28px] transition-all active:scale-[0.98] shadow-2xl uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-3 hover:bg-indigo-50"
              >
                {isLoading ? <i className="fas fa-circle-notch fa-spin"></i> : "Synchronize Access"}
              </button>

              {DEMO_MODE && (
                <div className="grid grid-cols-3 gap-2 mt-6">
                   <button type="button" onClick={() => handleDemoSync('owner')} className="p-3 bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 rounded-2xl text-[8px] font-black uppercase hover:bg-indigo-600/30 transition-all">Owner</button>
                   <button type="button" onClick={() => handleDemoSync('superadmin')} className="p-3 bg-amber-600/10 border border-amber-600/20 text-amber-500 rounded-2xl text-[8px] font-black uppercase hover:bg-amber-600/30 transition-all">Super</button>
                   <button type="button" onClick={() => handleDemoSync('admin')} className="p-3 bg-slate-800 border border-white/5 text-slate-400 rounded-2xl text-[8px] font-black uppercase hover:bg-slate-700 transition-all">Admin</button>
                </div>
              )}
          </div>
        </form>

        <div className="mt-10 pt-8 border-t border-white/5">
          <button 
            onClick={onBack}
            className="text-slate-500 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] transition-colors"
          >
            Return to Public Client
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
