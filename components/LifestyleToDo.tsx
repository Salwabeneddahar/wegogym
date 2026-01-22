import React, { useState, useEffect, useMemo } from 'react';
import { User, LifestyleTask, TaskCategory, Priority } from '../types';
import { lifestyleService } from '../services/lifestyleService';
import { todoService } from '../services/todoService';
import { alertService } from '../services/alertService';
import { apiService } from '../services/apiService';
import { communityService } from '../services/communityService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface LifestyleToDoProps {
  user: User;
  onUpdateUser: (u: User) => void;
}

const CATEGORIES: { id: TaskCategory; icon: string; color: string }[] = [
  { id: 'routine', icon: 'fa-clock', color: 'indigo' },
  { id: 'food', icon: 'fa-apple-whole', color: 'orange' },
  { id: 'fitness', icon: 'fa-dumbbell', color: 'emerald' },
  { id: 'health', icon: 'fa-heartbeat', color: 'rose' },
  { id: 'personal', icon: 'fa-user', color: 'slate' },
];

const LifestyleToDo: React.FC<LifestyleToDoProps> = ({ user, onUpdateUser }) => {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<LifestyleTask[]>(user.lifestyleTasks || []);
  const [isAdding, setIsAdding] = useState(false);
  const [isAddingLoading, setIsAddingLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toggleLoadingMap, setToggleLoadingMap] = useState<Record<string, boolean>>({});
  const [allAlertsLoading, setAllAlertsLoading] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>('default');
  const [taskToDelete, setTaskToDelete] = useState<LifestyleTask | null>(null);
  const [newTask, setNewTask] = useState<Partial<LifestyleTask>>({
    text: '',
    time: '08:00',
    category: 'routine',
    priority: 'medium',
    reminderEnabled: true,
  });

  useEffect(() => {
    setTasks(user.lifestyleTasks || []);
  }, [user.lifestyleTasks]);

  useEffect(() => {
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  const handleToggleAllAlerts = async () => {
    setActionError(null);
    setAllAlertsLoading(true);
    try {
      const isMuted = tasks.every(t => !t.reminderEnabled);
      const targetState = isMuted;
      if (targetState) {
        const granted = await alertService.requestGlobalPermission();
        if (!granted) {
          alert("Notification permissions required for this protocol.");
          setAllAlertsLoading(false);
          return;
        }
        setNotifPermission('granted');
      }
      const updated = await todoService.toggleAllAlerts(user.id, targetState);
      onUpdateUser({ ...user, lifestyleTasks: updated });
    } catch (err: any) {
      setActionError(err.message || 'Failed to toggle alerts');
    } finally {
      setAllAlertsLoading(false);
    }
  };

  const addTask = async () => {
    setActionError(null);
    if (!newTask.text?.trim()) return;
    setIsAddingLoading(true);
    try {
      const habitPayload = {
        title: newTask.text,
        description: newTask.description || '',
        priority: newTask.priority || 'medium',
        userId: user.id,
      };
      const savedHabit = await apiService.createHabit(habitPayload);
      const updatedTasks = [...tasks, {
        id: savedHabit.id,
        userId: user.id,
        text: newTask.text,
        time: newTask.time || '08:00',
        category: newTask.category || 'routine',
        priority: newTask.priority || 'medium',
        completed: false,
        reminderEnabled: newTask.reminderEnabled || true,
        notified: false,
        pointsAwarded: 0,
        description: newTask.description || '',
      }].sort((a, b) => a.time.localeCompare(b.time));
      // Persist tasks to backend/fallback store for durability
      try { await apiService.updateLifestyleTasks(user.id, updatedTasks); } catch {}
      onUpdateUser({ ...user, lifestyleTasks: updatedTasks });
      setIsAdding(false);
      setNewTask({ text: '', time: '08:00', category: 'routine', priority: 'medium', reminderEnabled: true });
    } catch (err: any) {
      setActionError(err.message || 'Failed to add task');
    } finally {
      setIsAddingLoading(false);
    }
  };

  const toggleTask = async (id: string) => {
    setActionError(null);
    setToggleLoadingMap(prev => ({ ...prev, [id]: true }));
    try {
      const { updatedTasks, pointDelta } = lifestyleService.toggleTask(tasks, id);
      const isNowComplete = lifestyleService.checkDailyCompletion(updatedTasks);
      const wasComplete = lifestyleService.checkDailyCompletion(tasks);
      if (isNowComplete && !wasComplete) {
        communityService.generateDailyWinPost(user);
      }
      await apiService.updateLifestyleTasks(user.id, updatedTasks);
      const newUser = await apiService.updateProfile(user.id, { points: (user.points || 0) + pointDelta });
      onUpdateUser({ ...newUser, lifestyleTasks: updatedTasks });
    } catch (err: any) {
      setActionError(err.message || 'Failed to toggle task');
    } finally {
      setToggleLoadingMap(prev => ({ ...prev, [id]: false }));
    }
  };

  const toggleSingleAlert = async (taskId: string) => {
    setActionError(null);
    setToggleLoadingMap(prev => ({ ...prev, [taskId]: true }));
    try {
      const updated = await todoService.toggleAlert(user.id, taskId);
      onUpdateUser({ ...user, lifestyleTasks: updated });
    } catch (err: any) {
      setActionError(err.message || 'Failed to toggle alert');
    } finally {
      setToggleLoadingMap(prev => ({ ...prev, [taskId]: false }));
    }
  };

  const handleDeleteTask = async () => {
    setActionError(null);
    if (!taskToDelete) return;
    setToggleLoadingMap(prev => ({ ...prev, [taskToDelete.id]: true }));
    try {
      const updated = await todoService.deleteTask(user.id, taskToDelete.id);
      onUpdateUser({ ...user, lifestyleTasks: updated });
      setTaskToDelete(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete task');
    } finally {
      if (taskToDelete) setToggleLoadingMap(prev => ({ ...prev, [taskToDelete.id]: false }));
    }
  };

  const allAlertsEnabled = tasks.length > 0 && tasks.every(t => t.reminderEnabled);

  return (
    <div className="max-w-4xl mx-auto space-y-8 md:space-y-12 page-transition">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <div>
          <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">{t('lifestyle.dailyProtocol')}</h2>
          <p className="text-slate-500 font-medium">{t('lifestyle.dailyProtocolSubtitle')}</p>
        </div>
          <div className="flex flex-col md:flex-row items-stretch gap-4 w-full md:w-auto">
          <button 
            onClick={handleToggleAllAlerts}
            disabled={allAlertsLoading}
            className={`px-6 py-4 rounded-3xl font-extrabold text-xs tracking-tight flex items-center justify-center gap-2 border transition-all ${
              allAlertsEnabled 
                ? 'bg-slate-900 dark:bg-slate-800 text-white border-transparent' 
                : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 border-amber-200/50'
            } ${allAlertsLoading ? 'opacity-50 cursor-wait' : ''}`}
          >
            <i className={`fas ${allAlertsEnabled ? 'fa-bell' : 'fa-bell-slash'}`}></i> 
            {allAlertsLoading ? t('common.loading') : (allAlertsEnabled ? t('lifestyle.disableAlerts') : t('lifestyle.enableAlerts'))}
          </button>
          
          <button 
            onClick={() => setIsAdding(true)}
            className="px-10 py-4 bg-indigo-600 text-white rounded-3xl font-extrabold text-sm tracking-tight hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-100 dark:shadow-indigo-900/40 active:scale-95"
          >
            <i className="fas fa-plus"></i> {t('lifestyle.newObjective')}
          </button>
        </div>
      </div>

      {isAdding && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-8 md:p-10 rounded-[40px] border border-indigo-100/50 dark:border-indigo-900/30 shadow-2xl"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            <div className="lg:col-span-2 space-y-2">
              <label className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest ml-1">{t('lifestyle.objectiveName')}</label>
              <input 
                type="text" 
                autoFocus
                className="w-full min-h-[52px] md:min-h-[48px] bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-4 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                value={newTask.text}
                onChange={e => setNewTask({...newTask, text: e.target.value})}
                placeholder="Morning cardio, deep hydration..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest ml-1">{t('lifestyle.targetTime')}</label>
              <input 
                type="time" 
                className="w-full min-h-[52px] md:min-h-[48px] bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-4 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                value={newTask.time}
                onChange={e => setNewTask({...newTask, time: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest ml-1">{t('lifestyle.priority')}</label>
              <select 
                className="w-full min-h-[52px] md:min-h-[48px] bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-6 py-4 font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all uppercase text-xs"
                value={newTask.priority}
                onChange={e => setNewTask({...newTask, priority: e.target.value as Priority})}
              >
                <option value="low">{t('lifestyle.standard')}</option>
                <option value="medium">{t('lifestyle.enhanced')}</option>
                <option value="high">{t('lifestyle.critical')}</option>
              </select>
            </div>
          </div>
          <div className="mt-8 flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1 flex gap-2 md:gap-3 w-full">
              {CATEGORIES.map(cat => (
                <button 
                  key={cat.id}
                  type="button"
                  onClick={() => setNewTask({...newTask, category: cat.id})}
                  className={`flex-1 min-h-[52px] md:min-h-[48px] p-4 rounded-2xl border transition-all flex items-center justify-center ${
                    newTask.category === cat.id 
                      ? `bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-600 text-white` 
                      : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-800 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <i className={`fas ${cat.icon} text-sm`}></i>
                </button>
              ))}
            </div>
            <div className="flex gap-4 w-full md:w-auto">
              <button onClick={() => setIsAdding(false)} className="min-h-[52px] md:min-h-[48px] px-8 py-4 text-slate-400 font-extrabold text-xs uppercase tracking-widest hover:text-slate-900 dark:hover:text-slate-200 flex items-center justify-center">{t('common.cancel')}</button>
              <button onClick={addTask} className="flex-1 md:flex-none min-h-[52px] md:min-h-[48px] px-10 py-4 bg-indigo-600 text-white rounded-2xl font-extrabold text-xs uppercase tracking-widest shadow-lg hover:bg-indigo-700 flex items-center justify-center">{t('lifestyle.finalize')}</button>
            </div>
          </div>
        </motion.div>
      )}

      <div className="space-y-4">
        {tasks.length === 0 ? (
          <div className="py-28 text-center glass-panel rounded-[48px] border-2 border-dashed border-slate-200/60 dark:border-slate-800/60">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-8">
              <i className="fas fa-layer-group text-3xl text-slate-300 dark:text-slate-700"></i>
            </div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-xl">{t('lifestyle.standby')}</h3>
            <p className="text-slate-400 font-medium max-w-xs mx-auto mt-2 leading-relaxed">{t('lifestyle.standbyDesc')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode='popLayout'>
              {tasks.map(task => {
                const category = CATEGORIES.find(c => c.id === task.category);
                return (
                  <motion.div 
                    key={task.id} 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`group glass-panel p-6 md:p-8 rounded-[32px] flex items-center justify-between transition-all duration-300 border border-slate-100/60 dark:border-slate-800/60 hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-none ${
                      task.completed ? 'opacity-40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-6 md:gap-8">
                      <button 
                        onClick={() => toggleTask(task.id)}
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl border-2 flex items-center justify-center transition-all ${
                          task.completed 
                            ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                            : 'border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-transparent hover:border-indigo-600 group-hover:text-indigo-200'
                        }`}
                      >
                        <i className="fas fa-check text-sm"></i>
                      </button>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 font-black text-[10px] md:text-xs bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-lg">
                            {task.time}
                          </span>
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-extrabold uppercase tracking-widest bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center gap-2`}>
                            <i className={`fas ${category?.icon}`}></i>
                            {t(`community.categories.${task.category}`)}
                          </span>
                          {task.priority === 'high' && (
                            <span className="text-[8px] font-black uppercase text-rose-500 tracking-[0.2em] animate-pulse">{t('lifestyle.critical')}</span>
                          )}
                        </div>
                        <h4 className={`text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white ${task.completed ? 'line-through decoration-indigo-500/30' : ''}`}>
                          {task.text}
                        </h4>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 md:gap-8">
                      <button 
                        onClick={() => toggleSingleAlert(task.id)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                          task.reminderEnabled 
                            ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800' 
                            : 'text-slate-300 dark:text-slate-600 hover:text-slate-500'
                        }`}
                        title="Toggle Alarm Protocol"
                      >
                        <i className={`fas ${task.reminderEnabled ? 'fa-bell' : 'fa-bell-slash'}`}></i>
                      </button>

                      <div className="text-right hidden sm:block">
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">{t('lifestyle.efficiency')}</p>
                        <p className={`font-black text-xl md:text-2xl ${task.completed ? 'text-emerald-500' : 'text-slate-900 dark:text-white opacity-40'}`}>
                          +{lifestyleService.calculatePoints(task)}
                        </p>
                      </div>
                      
                      <button 
                        onClick={() => setTaskToDelete(task)} 
                        className="w-10 h-10 rounded-2xl hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-400 dark:text-slate-600 hover:text-rose-500 transition-all flex items-center justify-center opacity-40 group-hover:opacity-100"
                        title={t('common.delete')}
                      >
                        <i className="fas fa-trash-can text-sm"></i>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Neural Confirmation Modal */}
      <AnimatePresence>
        {taskToDelete && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
              onClick={() => setTaskToDelete(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-md p-10 rounded-[48px] border border-white/10 shadow-2xl relative z-10 text-center"
            >
              <div className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-8">
                <i className="fas fa-trash-can text-3xl"></i>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase mb-4">Protocol Termination</h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-10">
                Are you sure you want to permanently terminate <span className="font-black text-slate-900 dark:text-white italic">"{taskToDelete.text}"</span> from your daily mission log?
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleDeleteTask}
                  className="w-full py-5 bg-rose-500 text-white rounded-3xl font-black uppercase text-[11px] tracking-widest shadow-xl shadow-rose-500/20 hover:bg-rose-600 active:scale-[0.98] transition-all"
                >
                  Confirm Termination
                </button>
                <button 
                  onClick={() => setTaskToDelete(null)}
                  className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Abort Action
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      <p className="text-center text-[10px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.5em] pt-8">
        {t('lifestyle.neuralHandshake')}
      </p>
    </div>
  );
};

export default LifestyleToDo;
