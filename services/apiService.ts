// apiService: front-end gateway to backend APIs with graceful fallbacks to local/in-memory stores when offline.
// Movement/Vault functions here map admin panel + client workout/library to /api/exercises endpoints.
import { User, LifestyleTask, MealLog, Theme, ExerciseDefinition, SystemSettings, SubscriptionPlan, NutritionTargets, ActivityLogEntry, AccountStatus, ReportTargetType, SystemSetting, VaultExercise, VaultComment, MediaType, FinancialLedgerEntry } from '../types';
import { securityService } from './securityService';
import { reportService } from './reportService';
import { systemSettingsService } from './systemSettingsService';
import { adminBillingService } from './adminBillingService';
import { paymentService } from './paymentService';
import { refundService } from './refundService';
import { likeStore } from './likeStore';
import { apiFallback } from './apiFallback';
import { platformStatusService } from './platformStatusService';
import { localDataStore } from './localDataStore';

let ai: any = null;
let aiInitialized = false;

const initializeAI = async () => {
  if (aiInitialized) return ai;
  aiInitialized = true;
  try {
    // Only try to load genai on server side (not in browser)
    if (typeof window === 'undefined' || process.env.API_KEY) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const gen = require('@google/genai');
      const GoogleGenAI = gen && (gen.GoogleGenAI || gen.GoogleGenerativeAI || gen.default?.GoogleGenerativeAI || gen.default?.GoogleGenAI);
      if (GoogleGenAI && process.env.API_KEY) ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
  } catch (err) {
    console.warn('[apiService] AI client unavailable, continuing without it', err);
    ai = null;
  }
  return ai;
};
const STORAGE_KEY_LIFESTYLE = 'wegogym_remote_lifestyle_v5';
const STORAGE_KEY_SYSTEM = 'wegogym_system_settings_v5';

const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  appStatus: 'Active',
  aiEnabled: true,
  aiTone: 'Supportive',
  aiVerbosity: 'Detailed',
  environment: 'DEMO'
};

const API_BASE_URL = 'http://localhost:5000/api';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getAuthToken = () => {
  return localStorage.getItem('wegogym_access_token');
};

const setAuthToken = (token: string | null) => {
  if (token) localStorage.setItem('wegogym_access_token', token);
  else localStorage.removeItem('wegogym_access_token');
};

async function request(path: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Try real backend first. If network/fetch fails, fall back to in-memory API.
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, Object.assign({ headers }, opts));
    if (res.status === 204) return null;
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((body && (body.message || body.error)) || `HTTP ${res.status}`);
      throw err;
    }
    return body;
  } catch (e) {
    // Network or server unreachable — use fallback layer.
    // Normalize path and method
    const method = (opts.method || 'GET').toUpperCase();
    const p = path.replace(/^\//, '');
    // Exercises
    if ((p === 'exercises' || p === 'exercises/') && method === 'GET') {
      return await apiFallback.getExercises();
    }
    if ((p === 'exercises' || p === 'exercises/') && method === 'POST') {
      const body = opts.body ? JSON.parse(opts.body as string) : {};
      return await apiFallback.upsertExercise(body);
    }
    const exMatch = p.match(/^exercises\/(.+?)(?:\/|$)(.*)$/);
    if (exMatch) {
      const exId = exMatch[1];
      const rest = exMatch[2] || '';
      if (!rest && method === 'GET') return await apiFallback.getExerciseById(exId);
      if (!rest && method === 'PUT') {
        const body = opts.body ? JSON.parse(opts.body as string) : {};
        return await apiFallback.upsertExercise({ ...body, id: exId } as any);
      }
      if (!rest && method === 'DELETE') return await apiFallback.deleteExercise(exId);
      if (rest.startsWith('comments')) {
        if (method === 'GET') return await apiFallback.getComments(exId);
        if (method === 'POST') {
          const body = opts.body ? JSON.parse(opts.body as string) : {};
          // simulated user
          const user = { id: 'local-dev-user', username: 'dev' } as any;
          return await apiFallback.postComment(exId, user, body.content || '');
        }
      }
      if (rest.startsWith('likes') && method === 'GET') {
        return await apiFallback.getLikes(exId);
      }
      if (rest.startsWith('likes') && method === 'POST') {
        return await apiFallback.toggleLike(exId);
      }
    }

    // Comments reactions
    const comMatch = p.match(/^comments\/(.+?)\/(.*)$/);
    if (comMatch) {
      const commentId = comMatch[1];
      const rest = comMatch[2];
      if (rest.startsWith('reactions') && method === 'POST') {
        const body = opts.body ? JSON.parse(opts.body as string) : {};
        await apiFallback.toggleReaction(commentId, body.reactionKey);
        // Return shape similar to backend (no content)
        return {};
      }
      if (rest.startsWith('reactions') && method === 'GET') {
        return apiFallback.getReactionSummary(commentId);
      }
    }

    // Media uploads (ringtones) - POST /media/ringtones
    if (p === 'media/ringtones' && method === 'POST') {
      const body = opts.body ? JSON.parse(opts.body as string) : {};
      return apiFallback.uploadRingtone(body.filename || `ring-${Date.now()}.mp3`, body.dataBase64 || '', body.contentType || 'audio/mpeg');
    }
    // Vault media upload fallback
    if (p === 'media/vault' && method === 'POST') {
      const body = opts.body ? JSON.parse(opts.body as string) : {};
      const filename = body.filename || `vault-${Date.now()}.dat`;
      const url = body.dataBase64 || '';
      const inferredType = body.contentType && body.contentType.includes('video') ? 'VIDEO' : body.contentType && body.contentType.includes('gif') ? 'GIF' : 'IMAGE';
      return { url, filename, type: inferredType };
    }

    // Security endpoints
    if (p === 'security/token/verify' && method === 'POST') {
      const token = getAuthToken();
      return apiFallback.verifyToken(token || undefined);
    }
    if (p === 'security/password/change' && method === 'POST') {
      const body = opts.body ? JSON.parse(opts.body as string) : {};
      const token = getAuthToken();
      const userId = token ? 'local-dev-user' : undefined;
      return apiFallback.changePassword(userId, body.currentPassword, body.newPassword);
    }

    // Subscription (Phase-9 local-only)
    if ((p === 'subscription/status' || p.startsWith('subscription/')) && method === 'GET') {
      let userId: string | undefined;
      const parts = p.split('/');
      if (parts[0] === 'subscription' && parts[1] && parts[1] !== 'status') userId = parts[1];
      return apiFallback.getSubscriptionStatus(userId);
    }
    if (p.startsWith('subscription') && method === 'POST') {
      const body = opts.body ? JSON.parse(opts.body as string) : {};
      const status = (body && body.status) || 'free';
      let userId: string | undefined = body.userId;
      const parts = p.split('/');
      if (parts[0] === 'subscription' && parts[1] && parts[1] !== 'status') userId = parts[1];
      return apiFallback.setSubscriptionStatus(status, userId);
    }

    // Support endpoints (fallback to shared localDataStore via apiFallback)
    if (p.startsWith('support')) {
      // /support/tickets [GET, POST]
      if ((p === 'support/tickets' || p === 'support/tickets/') && method === 'GET') {
        return await apiFallback.listSupportTickets();
      }
      if ((p === 'support/tickets' || p === 'support/tickets/') && method === 'POST') {
        const body = opts.body ? JSON.parse(opts.body as string) : {};
        return await apiFallback.createSupportTicket(body);
      }
      // /support/tickets/:id/messages [GET, POST]
      const tMatch = p.match(/^support\/tickets\/(.+?)\/(messages)?$/);
      if (tMatch) {
        const ticketId = tMatch[1];
        const isMessages = !!tMatch[2];
        if (isMessages && method === 'GET') {
          const t = apiFallback.listSupportTickets();
          const all = await t;
          const ticket = all.find((x: any) => x.id === ticketId);
          return ticket ? ticket.messages || [] : [];
        }
        if (isMessages && method === 'POST') {
          const body = opts.body ? JSON.parse(opts.body as string) : {};
          return await apiFallback.postSupportMessage(ticketId, body);
        }
      }
      // /support/tickets/:id/status [PATCH]
      const sMatch = p.match(/^support\/tickets\/(.+?)\/status$/);
      if (sMatch && method === 'PATCH') {
        const ticketId = sMatch[1];
        const body = opts.body ? JSON.parse(opts.body as string) : {};
        return await apiFallback.updateSupportStatus(ticketId, body.status);
      }
    }

    // Admin endpoints (fallback to in-memory/apiFallback)
    if (p === 'admin/comments' && method === 'GET') {
      // Return all comments from the system (in fallback, this is from exerciseStore/localDataStore)
      return [];
    }

    // Default: throw original error so callers can handle as before
    throw e;
  }
}

const getDefaultTargets = (goal: string): NutritionTargets => {
  switch (goal) {
    case 'Bulking': return { calories: 3000, protein: 180, carbs: 350, fat: 80 };
    case 'Cutting': return { calories: 2000, protein: 160, carbs: 150, fat: 50 };
    case 'Maintenance': return { calories: 2500, protein: 150, carbs: 250, fat: 70 };
    case 'Endurance': return { calories: 3200, protein: 140, carbs: 450, fat: 90 };
    default: return { calories: 2000, protein: 150, carbs: 250, fat: 70 };
  }
};

export const apiService = {
  // --- UNIFIED VAULT & COMMENTS API ---
  getVaultExercises: async (): Promise<VaultExercise[]> => {
    // Fetch all movements; calls backend /api/exercises, falls back to apiFallback.getExercises.
    // Used by admin vault and client Workout/Library.
    const body = await request('/exercises');
    return body?.exercises || body || [];
  },

  uploadVaultMedia: async (file: File): Promise<{ url: string; type: MediaType }> => {
    // Upload media as base64 to /api/media/vault (admin-protected). On failure, returns data URI fallback.
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const payload = { filename: file.name, dataBase64, contentType: file.type };
    const body = await request('/media/vault', { method: 'POST', body: JSON.stringify(payload) });
    const inferred: MediaType = body?.type || (file.type.includes('video') ? 'VIDEO' : file.type.includes('gif') ? 'GIF' : 'IMAGE');
    return { url: body?.url || dataBase64, type: inferred };
  },

  // Upload a ringtone/media file to backend (accepts File). Uses base64 JSON upload on backend.
  uploadRingtone: async (file: File): Promise<{ url: string; filename: string; contentType: string }> => {
    // Prefer direct backend endpoint; fallback will return data URI
    try {
      const reader = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      const payload = { filename: file.name, dataBase64: reader, contentType: file.type };
      const body = await request('/media/ringtones', { method: 'POST', body: JSON.stringify(payload) });
      return body;
    } catch (e) {
      // If request throws, the request() wrapper will attempt fallback mapping
      const body = await request('/media/ringtones', { method: 'POST', body: JSON.stringify({ filename: file.name, dataBase64: '' }) });
      return body;
    }
  },

  saveVaultExercise: async (exercise: VaultExercise): Promise<void> => {
    // Upsert movement. POST when no id, PUT /exercises/:id otherwise. Falls back to local store if offline.
    if (!exercise.id) {
      await request('/exercises', { method: 'POST', body: JSON.stringify(exercise) });
    } else {
      await request(`/exercises/${exercise.id}`, { method: 'PUT', body: JSON.stringify(exercise) });
    }
  },

  deleteVaultExercise: async (exerciseId: string): Promise<void> => {
    // Delete movement by id via DELETE /exercises/:id; apiFallback will prune local cache when offline.
    await request(`/exercises/${exerciseId}`, { method: 'DELETE' });
  },

  getExercises: async (): Promise<VaultExercise[]> => {
    const body = await request('/exercises');
    return body?.exercises || body || [];
  },

  getExerciseById: async (id: string): Promise<VaultExercise | null> => {
    return await request(`/exercises/${id}`);
  },

  getComments: async (exerciseId: string): Promise<VaultComment[]> => {
    return await request(`/exercises/${exerciseId}/comments`);
  },

  getAllCommentsAdmin: async (): Promise<VaultComment[]> => {
    return await request('/admin/comments');
  },

  postComment: async (exerciseId: string, user: User, content: string): Promise<VaultComment> => {
    const body = await request(`/exercises/${exerciseId}/comments`, { method: 'POST', body: JSON.stringify({ content }) });
    return body?.comment || body;
  },

  updateComment: async (commentId: string, userId: string, content: string): Promise<void> => {
    await request(`/comments/${commentId}`, { method: 'PATCH', body: JSON.stringify({ content }) });
  },

  deleteComment: async (commentId: string, userId: string, isAdmin = false): Promise<void> => {
    await request(`/comments/${commentId}`, { method: 'DELETE' });
  },

  moderateComment: async (commentId: string, hide: boolean): Promise<void> => {
    await request(`/comments/${commentId}/moderate`, { method: 'POST', body: JSON.stringify({ hide }) });
  },

  // --- Reactions ---
  getSupportedReactions: (): { key: string; emoji: string }[] => {
    return [
      { key: 'like', emoji: '👍' },
      { key: 'heart', emoji: '❤️' },
      { key: 'laugh', emoji: '😂' },
      { key: 'fire', emoji: '🔥' },
      { key: 'clap', emoji: '👏' },
      { key: 'wow', emoji: '😮' }
    ];
  },

  toggleReaction: async (commentId: string, reactionKey: string): Promise<void> => {
    await request(`/comments/${commentId}/reactions`, { method: 'POST', body: JSON.stringify({ reactionKey }) });
  },
  // ------------------------------------

  getGranularSettings: async (): Promise<SystemSetting[]> => {
    await sleep(300);
    return systemSettingsService.getSettings();
  },

  updateGranularSettings: async (updates: SystemSetting[], adminId: string): Promise<SystemSetting[]> => {
    await sleep(500);
    return systemSettingsService.updateSettings(updates, adminId);
  },

  reportEntity: async (user: User, targetType: ReportTargetType, targetId: string, reasonCode: string, text?: string, snapshot?: any): Promise<void> => {
    await sleep(400);
    return await reportService.submitReport(user, targetType, targetId, reasonCode, text, snapshot);
  },

  fetchExercises: async (query?: { category?: string; search?: string; userId?: string }): Promise<ExerciseDefinition[]> => {
    // Client-side filter helper over getVaultExercises; supports category filter, saved filter, and search.
    const all = await apiService.getVaultExercises();
    let results = [...all];

    if (query?.category && query.category !== 'all') {
      if (query.category === 'saved' && query.userId) {
        // Attempt to fetch current user from backend to determine favorites
        try {
          const profile = await request('/users/me');
          const favs = (profile?.user?.favorites) || [];
          results = results.filter(ex => favs.includes(ex.id));
        } catch {
          // Fallback: no favorites
          results = [];
        }
      } else {
        results = results.filter(ex => ex.category === query.category);
      }
    }

    if (query?.search) {
      const q = query.search.toLowerCase();
      results = results.filter(ex => 
        (ex.title && ex.title.toLowerCase().includes(q)) || 
        ex.id.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q)
      );
    }

    return results;
  },

  getAllUsers: async (): Promise<User[]> => {
    const body = await request('/users');
    return body?.users || [];
  },
  login: async (identifier: string, passcode: string): Promise<User> => {
    // Try backend, fallback to localDataStore
    try {
      const body = await request('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password: passcode }) });
      if (body?.accessToken) setAuthToken(body.accessToken);
      let user = body?.user as User;
      if (user) {
        try {
          const statusResp = await apiService.getSubscriptionStatus(user.id);
          const mappedPlan: SubscriptionPlan = statusResp.status === 'premium' ? 'Premium' : statusResp.status === 'free' ? 'Free' : user.subscriptionPlan || 'Free';
          user = { ...user, subscriptionPlan: mappedPlan };
          localDataStore.setSubscription(user.id, mappedPlan);
        } catch {}
        localDataStore.addUser(user);
        window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: user } }));
      }
      return user;
    } catch {
      // Fallback: find user in localDataStore and hydrate subscription from store
      let user = localDataStore.getUserById(identifier);
      const storedPlan = localDataStore.getSubscription(identifier) || 'Free';
      if (!user) {
        user = {
          id: identifier,
          username: identifier,
          email: '',
          role: 'user',
          status: 'Active',
          subscriptionPlan: storedPlan,
          created_at: new Date().toISOString(),
          lastActiveDate: new Date().toISOString(),
        } as User;
        localDataStore.addUser(user);
        window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: user } }));
      } else if (user.subscriptionPlan !== storedPlan) {
        user = { ...user, subscriptionPlan: storedPlan };
        localDataStore.updateUser(identifier, { subscriptionPlan: storedPlan });
      }
      setAuthToken(`local-token-${identifier}`);
      return user;
    }
  },

  register: async (userData: Partial<User> & { password?: string; passwordHash?: string }): Promise<User> => {
    // Accept either `password` or `passwordHash` from callers (Auth UI provides passwordHash)
    const password = (userData as any).password || (userData as any).passwordHash || '';
    try {
      const body = await request('/auth/register', { method: 'POST', body: JSON.stringify({ username: userData.username, email: userData.email, password }) });
      if (body?.accessToken) setAuthToken(body.accessToken);
      // Sync user to localDataStore
      if (body?.user) {
        localDataStore.addUser(body.user);
        window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: body.user } }));
      }
      return body?.user;
    } catch {
      // Fallback: create user in localDataStore
      const user: User = {
        id: userData.username!,
        username: userData.username!,
        email: userData.email || '',
        passwordHash: (userData as any).passwordHash || (userData as any).password || '',
        weight: (userData as any).weight || 0,
        height: (userData as any).height || 0,
        age: (userData as any).age || 0,
        goal: (userData as any).goal || 'Maintenance',
        role: 'user',
        status: 'Active',
        subscriptionPlan: 'Free',
        created_at: new Date().toISOString(),
        lastActiveDate: new Date().toISOString(),
        points: 0,
        waterIntake: 0,
        lifestyleTasks: [],
        meals: [],
        formScores: [],
        favorites: [],
        theme: 'light',
        language: 'en',
        nutritionTargets: { calories: 2000, protein: 150, carbs: 250, fat: 70 },
        streakCount: 0,
        hydrationLog: [],
        ...userData
      };
      localDataStore.addUser(user);
      window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: user } }));
      setAuthToken(`local-token-${user.id}`);
      return user;
    }
  },

  // --- Security helpers ---
  verifyToken: async (): Promise<{ valid: boolean; sub?: string | null }> => {
    return await request('/security/token/verify', { method: 'POST' });
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await request('/security/password/change', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
  },

  updateProfile: async (userId: string, updates: Partial<User>): Promise<User> => {
    // Try backend, fallback to localDataStore
    try {
      // Route certain payloads to specialized endpoints
      if ((updates as any).lifestyleTasks) {
        await request('/users/me/lifestyle/tasks', { method: 'PUT', body: JSON.stringify((updates as any).lifestyleTasks) });
      }
      if ((updates as any).nutritionTargets) {
        await request('/users/me/nutrition/targets', { method: 'POST', body: JSON.stringify((updates as any).nutritionTargets) });
      }
      if ((updates as any).hydrationLog) {
        const entries = (updates as any).hydrationLog as any[];
        for (const e of entries) {
          if (!e.id) await request('/users/me/hydration', { method: 'POST', body: JSON.stringify(e) });
        }
      }
      if ((updates as any).meals) {
        const meals = (updates as any).meals as any[];
        for (const m of meals) {
          if (!m.id) await request('/users/me/meals', { method: 'POST', body: JSON.stringify(m) });
          else await request(`/users/me/meals/${m.id}`, { method: 'PATCH', body: JSON.stringify(m) });
        }
      }
      // Map frontend camelCase keys to backend snake_case payload keys
      const keyMap: Record<string, string> = {
        username: 'username',
        profilePictureUrl: 'profile_picture_url',
        profile_picture_url: 'profile_picture_url',
        theme: 'theme',
        language: 'language',
        preferredLanguage: 'preferred_language',
        points: 'points',
        streakCount: 'streak_count',
        streak_count: 'streak_count',
        goal: 'goal',
        age: 'age',
        height: 'height',
        weight: 'weight',
        alarmSoundId: 'alarm_sound_id',
        customAlarmData: 'custom_alarm_data'
      };

      const payload: Record<string, any> = {};
      for (const k of Object.keys(updates || {})) {
        const mapped = keyMap[k] || k;
        payload[mapped] = (updates as any)[k];
      }
      if (Object.keys(payload).length > 0) {
        await request('/users/me', { method: 'PATCH', body: JSON.stringify(payload) });
      }
      // Return freshly fetched profile
      const profile = await request('/users/me');
      // Sync user to localDataStore
      if (profile?.user) {
        localDataStore.updateUser(userId, profile.user);
        window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: profile.user } }));
      }
      return profile?.user;
    } catch {
      // Fallback: update user in localDataStore
      localDataStore.updateUser(userId, updates);
      window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: localDataStore.getUserById(userId) } }));
      return localDataStore.getUserById(userId)!;
    }
  },

  deleteAccount: async (userId: string): Promise<void> => {
    // Use backend endpoint to delete current user's account
    await request('/users/me', { method: 'DELETE' });
    // Clear auth token and trigger logout for UI cleanup
    setAuthToken(null);
    try { window.dispatchEvent(new CustomEvent('logout')); } catch {}
  },

  updateSubscription: async (userId: string, plan: SubscriptionPlan): Promise<User> => {
    const statusPayload = plan === 'Premium' || plan === 'Pro' ? 'premium' : 'free';
    let effectivePlan: SubscriptionPlan = plan;
    try {
      const body = await apiService.setSubscriptionStatus(statusPayload, userId);
      effectivePlan = body.status === 'premium' ? (plan === 'Pro' ? 'Pro' : 'Premium') : 'Free';
    } catch {
      try {
        const resp = await apiFallback.setSubscriptionStatus(statusPayload, userId);
        effectivePlan = resp.status === 'premium' ? (plan === 'Pro' ? 'Pro' : 'Premium') : 'Free';
      } catch {}
    }
    localDataStore.setSubscription(userId, effectivePlan);
    const existing = localDataStore.getUserById(userId);
    if (existing) {
      const merged = { ...existing, subscriptionPlan: effectivePlan };
      localDataStore.updateUser(userId, { subscriptionPlan: effectivePlan });
      window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: merged } }));
      return merged;
    }
    // If user is not in localDataStore (e.g., first-time fallback), create a minimal record
    const minimal: User = {
      id: userId,
      username: userId,
      email: '',
      role: 'user',
      status: 'Active',
      subscriptionPlan: effectivePlan,
      created_at: new Date().toISOString(),
      lastActiveDate: new Date().toISOString(),
    } as User;
    localDataStore.addUser(minimal);
    window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type: 'users', payload: minimal } }));
    return minimal;
  },

  // Phase-9 local-only subscription helpers
  getSubscriptionStatus: async (userId?: string): Promise<{ status: 'free' | 'premium' }> => {
    try {
      const path = userId ? `/subscription/${encodeURIComponent(userId)}` : '/subscription/status';
      const body = await request(path);
      return body || { status: 'free' };
    } catch (e) {
      try { return await apiFallback.getSubscriptionStatus(userId); } catch { return { status: 'free' }; }
    }
  },

  setSubscriptionStatus: async (status: 'free' | 'premium', userId: string): Promise<{ status: 'free' | 'premium' }> => {
    const path = userId ? `/subscription/${encodeURIComponent(userId)}` : '/subscription';
    const body = await request(path, { method: 'POST', body: JSON.stringify({ status, userId }) });
    return body || { status: 'free' };
  },

  // Admin + Audit (Phase-10 local-only)
  adminLogin: async (username: string, password: string): Promise<any> => {
    try {
      const body = await request('/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      return body;
    } catch (e) {
      // fallback mapping: call fallback directly
      return await apiFallback.adminLogin(username, password);
    }
  },

  listAdmins: async (): Promise<any[]> => {
    try { const body = await request('/admin/users'); return body?.admins || body || []; } catch { return apiFallback.listAdmins(); }
  },

  getAuditEntries: async (since?: string): Promise<any[]> => {
    try { const body = await request(`/admin/audit${since ? `?since=${encodeURIComponent(since)}` : ''}`); return body?.entries || body || []; } catch { return apiFallback.getAudit(since); }
  },

  appendAudit: async (entry: any): Promise<any> => {
    try { const body = await request('/admin/audit', { method: 'POST', body: JSON.stringify(entry) }); return body?.entry || body; } catch { return apiFallback.appendAudit(entry); }
  },

  executeSubscriptionRefund: async (user: User, reasonCode: string, feedback: string): Promise<User> => {
    await sleep(1000);
    const planBefore = user.subscriptionPlan;
    const amount = planBefore === 'Premium' ? 29 : planBefore === 'Pro' ? 12 : 0;
    const reasonLabels: Record<string, string> = {
      'not_satisfied': 'Not satisfied with features',
      'expensive': 'Plan is too expensive',
      'tech_issues': 'Technical difficulties',
      'switched': 'Switched to another app',
      'other': 'Other reason'
    };
    await refundService.requestRefund(
      `PENDING-TXN-${user.id.slice(0, 4)}`, 
      user.id, 
      reasonLabels[reasonCode] || reasonCode,
      {
        username: user.username,
        plan: planBefore,
        amount: amount,
        feedback: feedback || "No additional message provided",
        original_transaction_id: `TXN-ORIG-${user.id.slice(0, 4)}`,
        refund_status: 'REQUESTED',
        reason_code: reasonCode,
        reason_label: reasonLabels[reasonCode] || reasonCode,
        feedback_text: feedback || "No additional message provided",
        refund_requested_at: new Date().toISOString()
      }
    );
    const updatedUser = await apiService.updateProfile(user.id, { 
      refundStatus: 'REQUESTED',
      refundRequestedAt: new Date().toISOString()
    });
    return updatedUser;
  },

  getLifestyleTasks: async (userId: string): Promise<LifestyleTask[]> => {
    try {
      const body = await request('/users/me/lifestyle/tasks');
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        store[userId] = body || [];
        localStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(store));
      } catch {}
      return body || [];
    } catch {
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        return store[userId] || [];
      } catch {
        return [];
      }
    }
  },

  saveTask: async (userId: string, task: Partial<LifestyleTask>): Promise<LifestyleTask> => {
    try {
      const body = await request('/users/me/lifestyle/tasks', { method: 'POST', body: JSON.stringify(task) });
      // sync to local cache
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        const list: LifestyleTask[] = store[userId] || [];
        if (body && body.id) {
          const newTask: LifestyleTask = Object.assign({ id: body.id }, task) as LifestyleTask;
          list.push(newTask);
          store[userId] = list;
          localStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(store));
        }
      } catch {}
      return body;
    } catch {
      // fallback to local cache only
      const newTask: LifestyleTask = Object.assign({ id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}` }, task) as LifestyleTask;
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        const list: LifestyleTask[] = store[userId] || [];
        store[userId] = [...list, newTask];
        localStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(store));
      } catch {}
      return newTask as any;
    }
  },

  updateLifestyleTasks: async (userId: string, updatedTasks: LifestyleTask[]): Promise<void> => {
    try {
      await request('/users/me/lifestyle/tasks', { method: 'PUT', body: JSON.stringify(updatedTasks) });
      // also update local cache for resiliency
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        store[userId] = updatedTasks || [];
        localStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(store));
      } catch {}
    } catch {
      // fallback: store only locally
      try {
        const storeRaw = localStorage.getItem(STORAGE_KEY_LIFESTYLE);
        const store = storeRaw ? JSON.parse(storeRaw) : {};
        store[userId] = updatedTasks || [];
        localStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(store));
      } catch {}
    }
  },

  toggleFavorite: async (userId: string, exerciseId: string): Promise<void> => {
    // Persist favorites via backend; no client-side user-store fallback.
    try {
      await request('/users/me/favorites', { method: 'POST', body: JSON.stringify({ exerciseId }) });
    } catch (e) {
      console.warn('[apiService] toggleFavorite failed (backend may be unavailable)', e);
    }
  },

  aiAnalyzeMeal: async (base64: string, lang: string): Promise<Partial<MealLog>> => {
    try {
      // First try image-based AI analysis if available
      await initializeAI();
      if (ai && ai.models && typeof ai.models.generateContent === 'function') {
        try {
          const prompt = `Analyze food in this image. Return JSON with name, calories, protein, carbs, fat, healthScore (0-100), pros (array), cons (array), improvementTip. Language: ${lang}.`;
          const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: [{ text: prompt }] });
          const text = response && (typeof response.text === 'function' ? response.text() : response.text);
          return JSON.parse(text || '{}');
        } catch (e) {
          console.warn('[apiService] Image-based AI failed, will try fallback', e);
        }
      }
    } catch (err) {
      console.warn('[apiService] AI initialization failed', err);
    }
    
    // Fallback: Use apiFallback which now includes USDA lookup
    return await apiFallback.aiAnalyzeMeal(base64, lang) as Partial<MealLog>;
  },

  aiInterpretVoice: async (
    text: string,
    user: User,
    lang: string,
    history?: { role: 'user' | 'assistant'; text: string }[]
  ): Promise<any> => {
    // Primary: try local Ollama (no key, local-only)
    const buildPrompt = () => {
      const historyText = (history || [])
        .slice(-8)
        .map(m => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
        .join('\n');
      return [
        `You are WegoGym's local voice coach. Be concise but rich (3-6 sentences), stay supportive, and keep context.`,
        `User goal: ${user?.goal || 'general fitness'}. Language: ${lang}.`,
        `Recent conversation:`,
        historyText || 'None yet.',
        `New user input: ${text}`,
        `Respond with plain text only (no JSON), and include a follow-up question to keep the dialogue going.`
      ].join('\n');
    };

    const tryOllama = async () => {
      const prompt = buildPrompt();
      const resp = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt,
          stream: false,
          options: { temperature: 0.7, top_p: 0.9, num_predict: 200 }
        })
      });
      const json = await resp.json();
      const reply = (json && (json.response || json.data || '')) as string;
      if (!reply) throw new Error('Empty response from Ollama');
      return { message: reply.trim() };
    };

    try {
      return await tryOllama();
    } catch (err) {
      console.warn('[apiService] local Ollama unavailable, falling back to rule-based', err);
    }

    // Final fallback: rule-based local responder
    return await apiFallback.aiInterpretVoice(text, user, lang, history);
  },

  isLiked: async (exerciseId: string, userId: string): Promise<boolean> => {
    const body = await request(`/exercises/${exerciseId}/likes/me`);
    return !!(body && body.isLiked);
  },

  getLikeCount: async (exerciseId: string): Promise<number> => {
    const body = await request(`/exercises/${exerciseId}/likes`);
    return (body && (body.count ?? body.total ?? 0)) || 0;
  },

  toggleLike: async (exerciseId: string, userId: string): Promise<{ isLiked: boolean; count: number }> => {
    const body = await request(`/exercises/${exerciseId}/likes/toggle`, { method: 'POST' });
    return body || { isLiked: false, count: 0 };
  },

  getSystemSettings: (): SystemSettings => {
    return DEFAULT_SYSTEM_SETTINGS;
  }

  ,

  // --- Meals / Hydration / Nutrition ---
  listMeals: async (): Promise<MealLog[]> => {
    const body = await request('/users/me/meals');
    return body || [];
  },

  getMeal: async (id: string): Promise<MealLog | null> => {
    return await request(`/users/me/meals/${id}`);
  },

  createMeal: async (meal: Partial<MealLog>): Promise<MealLog> => {
    return await request('/users/me/meals', { method: 'POST', body: JSON.stringify(meal) });
  },

  updateMeal: async (id: string, meal: Partial<MealLog>): Promise<MealLog> => {
    return await request(`/users/me/meals/${id}`, { method: 'PATCH', body: JSON.stringify(meal) });
  },

  deleteMeal: async (id: string): Promise<void> => {
    await request(`/users/me/meals/${id}`, { method: 'DELETE' });
  },

  addMealImage: async (mealId: string, imageMeta: { filename: string; url: string; mime_type: string; size_bytes: number }) => {
    return await request(`/users/me/meals/${mealId}/images`, { method: 'POST', body: JSON.stringify(imageMeta) });
  },

  listMealImages: async (mealId: string) => {
    return await request(`/users/me/meals/${mealId}/images`);
  },

  listHydration: async () => {
    return await request('/users/me/hydration');
  },

  addHydration: async (entry: any) => {
    return await request('/users/me/hydration', { method: 'POST', body: JSON.stringify(entry) });
  },

  deleteHydration: async (id: string) => {
    await request(`/users/me/hydration/${id}`, { method: 'DELETE' });
  },

  getNutritionTargets: async (): Promise<NutritionTargets> => {
    return await request('/users/me/nutrition/targets');
  },

  updateNutritionTargets: async (targets: NutritionTargets) => {
    return await request('/users/me/nutrition/targets', { method: 'POST', body: JSON.stringify(targets) });
  },

  // --- Preferences & Summary ---
  getPreferences: async () => {
    return await request('/users/me/preferences');
  },

  updatePreferences: async (prefs: any) => {
    return await request('/users/me/preferences', { method: 'PATCH', body: JSON.stringify(prefs) });
  },

  getSummary: async () => {
    return await request('/users/me/summary');
  },

  // --- Habits ---
  listHabits: async (): Promise<any[]> => {
    return await request('/users/me/habits');
  },

  createHabit: async (habit: { title: string; description?: string; priority: string; userId: string }): Promise<{ id: string }> => {
    try {
      const body = await request('/habits', {
        method: 'POST',
        body: JSON.stringify(habit),
        headers: { 'Content-Type': 'application/json' }
      });
      return body;
    } catch (e) {
      // fallback to local-only persistence
      try {
        return apiFallback.createHabit(habit);
      } catch {
        throw e;
      }
    }
  },

  updateHabit: async (id: string, updates: Partial<{ title: string; description: string; priority: string; userId: string }>): Promise<void> => {
    await request(`/habits/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });
  },

  deleteHabit: async (id: string): Promise<void> => {
    await request(`/habits/${id}`, { method: 'DELETE' });
  }
  ,
  // --- Support / Helpdesk ---
  listSupportTickets: async () => {
    const body = await request('/support/tickets');
    return body || [];
  },
  createSupportTicket: async (payload: { subject: string; userEmail: string; message?: string; userId?: string }) => {
    const body = await request('/support/tickets', { method: 'POST', body: JSON.stringify(payload) });
    return body;
  },
  postSupportMessage: async (ticketId: string, message: { from: string; content: string; fromRole?: string }) => {
    const body = await request(`/support/tickets/${ticketId}/messages`, { method: 'POST', body: JSON.stringify(message) });
    return body;
  },
  getSupportMessages: async (ticketId: string) => {
    const body = await request(`/support/tickets/${ticketId}/messages`);
    return body || [];
  },
  updateSupportStatus: async (ticketId: string, status: 'open' | 'pending' | 'closed') => {
    const body = await request(`/support/tickets/${ticketId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    return body;
  }
  ,
  // Subscribe helpers: poll every 5s and refresh on window focus for near-real-time updates
  subscribeSupportTickets: (callback: (tickets: any[]) => void) => {
    let stopped = false;
    const poll = async () => {
      try {
        const list = await apiService.listSupportTickets();
        if (!stopped) callback(list || []);
      } catch (e) { /* ignore */ }
    };
    // initial
    poll();
    const iv = setInterval(poll, 5000);
    const onFocus = () => { poll(); };
    window.addEventListener('focus', onFocus);
    // If we are in fallback/localDataStore mode, emit updates instantly via the shared bus
    const unsubLocal = localDataStore.subscribe((type, payload) => {
      if (type === 'support' && !stopped) {
        poll();
      }
    });
    return () => { stopped = true; clearInterval(iv); window.removeEventListener('focus', onFocus); unsubLocal && unsubLocal(); };
  },
  subscribeTicketMessages: (ticketId: string, callback: (messages: any[]) => void) => {
    let stopped = false;
    const poll = async () => {
      try {
        const msgs = await apiService.getSupportMessages(ticketId);
        if (!stopped) callback(msgs || []);
      } catch (e) { /* ignore */ }
    };
    poll();
    const iv = setInterval(poll, 5000);
    const onFocus = () => { poll(); };
    window.addEventListener('focus', onFocus);
    const unsubLocal = localDataStore.subscribe((type, payload) => {
      if (type === 'support' && payload && payload.ticketId === ticketId && !stopped) {
        poll();
      }
    });
    return () => { stopped = true; clearInterval(iv); window.removeEventListener('focus', onFocus); unsubLocal && unsubLocal(); };
  }
};
