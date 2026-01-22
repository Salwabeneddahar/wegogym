// Local-only fallback API used when the backend is unavailable. Stores demo data in memory
// (and occasionally localStorage) so the UI stays interactive across vault, comments, likes,
// reactions, subscriptions, support, and AI demo flows. No network calls are made here.
import { VaultExercise, VaultComment, User, SubscriptionPlan } from '../types';
import { localDataStore } from './localDataStore';

// Minimal UUID v4 generator (no dependency)
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// In-memory fallback store for exercises/comments/likes/reactions only (users/subscriptions live in localDataStore)
const exercises: Record<string, VaultExercise> = {};
const comments: Record<string, VaultComment[]> = {};
const likes: Record<string, Set<string>> = {};
const reactions: Record<string, Record<string, Set<string>>> = {};
const FALLBACK_USER_ID = 'local-demo-user';

// Seed a handful of demo exercises plus starter comments/like maps so the UI has content on first load.
function seedDefaults() {
  if (Object.keys(exercises).length) return;
  const workoutExercises: VaultExercise[] = [
    {
      id: 'workout-squat',
      labelKey: 'vault.exercises.barbell_squats',
      title: 'Barbell Squats',
      description: 'A basic bodyweight squat exercise',
      category: 'legs',
      imageUrl: '',
      mediaAssets: [],
      mediaType: 'IMAGE',
      difficulty: 'beginner',
      equipmentKey: 'barbell',
      metValue: 5.0,
      instructions: [
        { id: 'squat-1', order: 1, text: 'Rest bar on upper traps, feet shoulder-width apart.', key: 'vault.exercises.barbell_squats.i1' },
        { id: 'squat-2', order: 2, text: 'Sit back and lower hips until thighs are parallel to floor.', key: 'vault.exercises.barbell_squats.i2' },
        { id: 'squat-3', order: 3, text: 'Keep chest up and core tight.', key: 'vault.exercises.barbell_squats.i3' },
        { id: 'squat-4', order: 4, text: 'Drive through heels to return to standing.', key: 'vault.exercises.barbell_squats.i4' }
      ],
      targetMuscles: ['quadriceps', 'glutes', 'hamstrings'],
      commonMistakes: ['knees_caving_in', 'shallow_depth', 'leaning_forward'],
      isPublic: true
    } as any,
    {
      id: 'workout-pushup',
      labelKey: 'vault.exercises.standard_pushups',
      title: 'Pushups',
      description: 'A standard bodyweight push-up exercise',
      category: 'chest',
      imageUrl: '',
      mediaAssets: [],
      mediaType: 'IMAGE',
      difficulty: 'beginner',
      equipmentKey: 'none',
      metValue: 4.0,
      instructions: [
        { id: 'pushup-1', order: 1, text: 'Start in a high plank position.', key: 'vault.exercises.standard_pushups.i1' },
        { id: 'pushup-2', order: 2, text: 'Lower your body until your chest nearly touches the floor.', key: 'vault.exercises.standard_pushups.i2' },
        { id: 'pushup-3', order: 3, text: 'Push back up to the starting position.', key: 'vault.exercises.standard_pushups.i3' }
      ],
      targetMuscles: ['pectorals', 'triceps', 'front_deltoids'],
      commonMistakes: ['body_sagging', 'elbows_flaring', 'incomplete_range'],
      isPublic: true
    } as any,
    {
      id: 'workout-lunge',
      labelKey: 'vault.exercises.walking_lunges',
      title: 'Walking Lunges',
      description: 'A walking lunge exercise for leg strength',
      category: 'legs',
      imageUrl: '',
      mediaAssets: [],
      mediaType: 'IMAGE',
      difficulty: 'intermediate',
      equipmentKey: 'none',
      metValue: 4.5,
      instructions: [
        { id: 'lunge-1', order: 1, text: 'Step forward with one leg, lowering hips until both knees are at 90 degrees.', key: 'vault.exercises.walking_lunges.i1' },
        { id: 'lunge-2', order: 2, text: 'Push off the back foot to step forward into the next lunge.', key: 'vault.exercises.walking_lunges.i2' },
        { id: 'lunge-3', order: 3, text: 'Maintain an upright posture.', key: 'vault.exercises.walking_lunges.i3' }
      ],
      targetMuscles: ['quadriceps', 'glutes', 'hamstrings'],
      commonMistakes: ['forward_knee_over_toes', 'leaning_forward', 'short_stride'],
      isPublic: true
    } as any,
    {
      id: 'workout-plank',
      labelKey: 'vault.exercises.forearm_plank',
      title: 'Forearm Plank',
      description: 'A core-strengthening plank exercise',
      category: 'core',
      imageUrl: '',
      mediaAssets: [],
      mediaType: 'IMAGE',
      difficulty: 'beginner',
      equipmentKey: 'none',
      metValue: 3.5,
      instructions: [
        { id: 'plank-1', order: 1, text: 'Rest on forearms and toes.', key: 'vault.exercises.forearm_plank.i1' },
        { id: 'plank-2', order: 2, text: 'Maintain a straight line from head to heels.', key: 'vault.exercises.forearm_plank.i2' },
        { id: 'plank-3', order: 3, text: 'Engage core and glutes.', key: 'vault.exercises.forearm_plank.i3' },
        { id: 'plank-4', order: 4, text: 'Avoid sagging hips.', key: 'vault.exercises.forearm_plank.i4' }
      ],
      targetMuscles: ['rectus_abdominis', 'obliques', 'lower_back'],
      commonMistakes: ['hips_sagging', 'hips_too_high', 'neck_strain'],
      isPublic: true
    } as any
  ];

  // Add all workout exercises
  workoutExercises.forEach(ex => {
    exercises[ex.id] = ex;
    comments[ex.id] = [
      {
        id: `c-${ex.id}`,
        exerciseId: ex.id,
        userId: FALLBACK_USER_ID,
        content: 'Great exercise!',
        createdAt: new Date().toISOString(),
        hidden: false
      } as any
    ];
    likes[ex.id] = new Set();
    reactions[`c-${ex.id}`] = {};
  });
}
seedDefaults();

export const apiFallback = {
  getExercises: async (): Promise<VaultExercise[]> => {
    await Promise.resolve();
    return Object.values(exercises);
  },

  upsertExercise: async (payload: VaultExercise): Promise<VaultExercise> => {
    const now = new Date().toISOString();
    const existing = exercises[payload.id];
    const normalized: VaultExercise = Object.assign({}, existing || {}, payload, {
      id: payload.id,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      mediaAssets: payload.mediaAssets || existing?.mediaAssets || [],
      instructions: payload.instructions || existing?.instructions || [],
      targetMuscles: payload.targetMuscles || existing?.targetMuscles || [],
      commonMistakes: payload.commonMistakes || existing?.commonMistakes || []
    });
    exercises[normalized.id] = normalized as any;
    return normalized;
  },

  deleteExercise: async (id: string): Promise<void> => {
    delete exercises[id];
    delete comments[id];
    delete likes[id];
  },

  getExerciseById: async (id: string): Promise<VaultExercise | null> => {
    await Promise.resolve();
    return exercises[id] || null;
  },

  getComments: async (exerciseId: string): Promise<VaultComment[]> => {
    await Promise.resolve();
    return comments[exerciseId] ? [...comments[exerciseId]] : [];
  },

  postComment: async (exerciseId: string, user: any, content: string): Promise<VaultComment> => {
    const c: VaultComment = {
      id: uuidv4(),
      exerciseId,
      userId: user?.id || FALLBACK_USER_ID,
      content,
      createdAt: new Date().toISOString(),
      hidden: false
    } as any;
    comments[exerciseId] = comments[exerciseId] || [];
    comments[exerciseId].push(c);
    reactions[c.id] = {};
    return c;
  },

  toggleLike: async (exerciseId: string): Promise<{ isLiked: boolean; count: number }> => {
    likes[exerciseId] = likes[exerciseId] || new Set();
    const set = likes[exerciseId];
    if (set.has(FALLBACK_USER_ID)) {
      set.delete(FALLBACK_USER_ID);
    } else {
      set.add(FALLBACK_USER_ID);
    }
    return { isLiked: set.has(FALLBACK_USER_ID), count: set.size };
  },

  getLikes: async (exerciseId: string): Promise<{ count: number; isLiked?: boolean }> => {
    likes[exerciseId] = likes[exerciseId] || new Set();
    const set = likes[exerciseId];
    return { count: set.size, isLiked: set.has(FALLBACK_USER_ID) };
  },

  toggleReaction: async (commentId: string, reactionKey: string): Promise<void> => {
    reactions[commentId] = reactions[commentId] || {};
    const map = reactions[commentId];
    map[reactionKey] = map[reactionKey] || new Set();
    const s = map[reactionKey];
    if (s.has(FALLBACK_USER_ID)) s.delete(FALLBACK_USER_ID);
    else s.add(FALLBACK_USER_ID);
  },

  // Helper to return reaction summary expected by frontend
  getReactionSummary: (commentId: string) => {
    const map = reactions[commentId] || {};
    return Object.keys(map).map(k => ({ key: k, count: (map[k] && map[k].size) || 0, you: (map[k] && map[k].has(FALLBACK_USER_ID)) || false }));
  }
  ,

  // Ringtone/media upload (accepts base64 dataURI or base64 payload)
  uploadRingtone: async (filename: string, dataBase64: string, contentType?: string) => {
    // In fallback we return a data: URI style url so UI can play it
    const comma = dataBase64.indexOf(',');
    const base64 = comma !== -1 ? dataBase64.slice(comma + 1) : dataBase64;
    const dataUri = `data:${contentType || 'audio/mpeg'};base64,${base64}`;
    return { url: dataUri, filename, contentType: contentType || 'audio/mpeg' };
  },

  // Security helpers
  verifyToken: async (token?: string) => {
    await Promise.resolve();
    return { valid: !!token, sub: token ? FALLBACK_USER_ID : null };
  },

  changePassword: async (userId: string, currentPassword: string, newPassword: string) => {
    await Promise.resolve();
    // In fallback we accept any change for the local developer user
    if (userId !== FALLBACK_USER_ID) throw new Error('User not found');
    return { message: 'Password changed (fallback)' };
  }
  ,

  // Subscription demo (Phase-9 local-only)
  getSubscriptionStatus: async (userId?: string) => {
    // Use current user if not provided
    const uid = userId || FALLBACK_USER_ID;
    return { status: localDataStore.getSubscription(uid) as 'free' | 'premium' };
  },

  setSubscriptionStatus: async (status: 'free' | 'premium', userId?: string) => {
    if (!userId) throw new Error('User ID required for subscription update');
    const plan = status === 'free' ? 'Free' : status === 'premium' ? 'Premium' : 'Free';
    localDataStore.setSubscription(userId, plan as SubscriptionPlan);
    return { status: localDataStore.getSubscription(userId) as 'free' | 'premium' };
  },

  // Admin + Audit (Phase-10 local-only)
  adminLogin: async (username: string, password: string) => {
    // Accept any username/password for local-only demo, create admin user if not exists
    let admin = localDataStore.getUserById(username);
    if (!admin) {
      admin = {
        id: username,
        username,
        email: '',
        role: 'admin',
        status: 'Active',
        subscriptionPlan: 'Free',
        created_at: new Date().toISOString(),
        lastActiveDate: new Date().toISOString(),
      } as User;
      localDataStore.addUser(admin);
    }
    const token = `local-admin-token-${username}`;
    return { token, admin };
  },

  listAdmins: async (): Promise<User[]> => {
    // Return all users with role 'admin' or 'super_admin'
    return localDataStore.getUsers().filter(u => u.role === 'admin' || u.role === 'super_admin');
  },

  appendAudit: async (entry: any) => {
    // Reuse previous in-memory structure: attach an id/timestamp
    const e = Object.assign({ id: `audit-${Date.now()}-${Math.floor(Math.random()*1000)}`, timestamp: new Date().toISOString() }, entry || {});
    // store in an ad-hoc array on fallback for simplicity
    (apiFallback as any)._audit = (apiFallback as any)._audit || [];
    (apiFallback as any)._audit.push(e);
    return e;
  },

  getAudit: async (since?: string) => {
    const arr = (apiFallback as any)._audit || [];
    if (!since) return arr.slice();
    const t = new Date(since).getTime();
    return arr.filter((a: any) => new Date(a.timestamp).getTime() >= t);
  }
  ,

  // AI stubs (Phase-11 local-only with USDA API integration)
  aiAnalyzeMeal: async (base64: string, lang = 'en') => {
    // List of common meal names to randomly select from
    const commonMeals = [
      'Grilled Chicken with Rice', 'Caesar Salad', 'Pasta Carbonara', 'Salmon with Vegetables',
      'Beef Steak with Potatoes', 'Greek Salad', 'Vegetable Stir Fry', 'Grilled Fish with Lemon',
      'Chicken Breast with Broccoli', 'Turkey Sandwich', 'Egg Scramble', 'Avocado Toast',
      'Tuna Salad', 'Roasted Vegetables', 'Chicken Curry', 'Shrimp Pasta', 'Bean Chili',
      'Quinoa Bowl', 'Tofu Stir Fry', 'Grilled Chicken Wrap', 'Protein Smoothie Bowl'
    ];
    
    try {
      if (typeof window !== 'undefined') {
        // Browser environment - assign a realistic meal name
        const mealName = commonMeals[Math.floor(Math.random() * commonMeals.length)];
        return {
          name: mealName,
          calories: Math.floor(300 + Math.random() * 400),
          protein: Math.floor(15 + Math.random() * 35),
          carbs: Math.floor(25 + Math.random() * 60),
          fat: Math.floor(8 + Math.random() * 25),
          healthScore: Math.floor(60 + Math.random() * 40),
          pros: ['Balanced macros', 'Good nutrition'],
          cons: [],
          improvementTip: 'This is a good meal choice for your fitness goals.'
        } as any;
      }
    } catch (e) {
      console.warn('[apiFallback] aiAnalyzeMeal failed', e);
    }
    
    // Final fallback: return a default meal analysis
    return {
      name: 'Default Meal',
      calories: 350,
      protein: 20,
      carbs: 40,
      fat: 12,
      healthScore: 70,
      pros: ['Balanced'],
      cons: [],
      improvementTip: 'Log your actual meals for personalized nutrition tracking.'
    } as any;
  },

  aiInterpretVoice: async (
    text: string,
    user: any,
    lang = 'en',
    history?: { role: 'user' | 'assistant'; text: string }[]
  ) => {
    await Promise.resolve();
    const t = (text || '').toLowerCase();
    const goal = user?.goal || 'general fitness';

    // Basic intent extraction for a few actions
    if ((t.includes('add') || t.includes('create')) && (t.includes('habit') || t.includes('task') || t.includes('todo'))) {
      const title = text.replace(/add|create|habit|task|todo/gi, '').trim() || 'New habit';
      return { action: 'ADD_HABIT', value: { title }, message: `Adding to your habits: ${title}` };
    }
    if ((t.includes('share') && t.includes('win')) || t.includes('daily win')) return { action: 'SHARE_DAILY_WIN', value: text, message: 'Daily win queued for community.' };
    if ((t.includes('post') && t.includes('community')) || t.includes('share to community')) return { action: 'SHARE_COMMUNITY_POST', value: text, message: 'Posted to the community feed.' };
    if (t.includes('read') && t.includes('feed')) return { action: 'READ_COMMUNITY_FEED', message: 'Let me read the latest from the feed.' };
    if (t.includes('motivation') || t.includes('quote')) return { action: 'READ_DAILY_MOTIVATION', message: "Here's today's motivation." };
    if ((t.includes('log') || t.includes('add')) && t.includes('water')) return { action: 'LOG_WATER', value: { ml: 250 }, message: 'Logging 250ml of water.' };

    // Conversational fallback: craft a multi-sentence coaching reply using history
    const recent = (history || []).slice(-4).map(m => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`).join(' | ');
    const reply = [
      `Got it. Based on your goal (${goal}), here’s what I recommend: stay hydrated, get a solid warm-up, and focus on steady form.`,
      `You said: ${text}`,
      recent ? `Context so far: ${recent}.` : '',
      `Want me to queue a quick workout or log a habit for you next?`
    ].filter(Boolean).join(' ');

    return { action: null, value: null, message: reply };
  },

  aiVisionCoach: async (imageBase64: string, context?: any) => {
    await Promise.resolve();
    return { message: 'Vision coach is in demo mode — provide clear image for actual feedback.', suggestions: ['Keep your chest up', 'Maintain neutral spine'] } as any;
  },

  // Support tickets + messages (local fallback backed by localDataStore)
  listSupportTickets: async () => {
    await Promise.resolve();
    return localDataStore.getSupportTickets();
  },

  createSupportTicket: async (payload: { subject: string; userEmail: string; message?: string; userId?: string }) => {
    await Promise.resolve();
    const t = localDataStore.createSupportTicket(payload);
    // If an initial message was provided, add it
    if (payload.message) {
      localDataStore.postSupportMessage(t.id, { from: payload.userEmail || payload.userId || 'user', content: payload.message, fromRole: 'user' });
    }
    return t;
  },

  postSupportMessage: async (ticketId: string, message: { from: string; content: string; fromRole?: string }) => {
    await Promise.resolve();
    return localDataStore.postSupportMessage(ticketId, message);
  },

  updateSupportStatus: async (ticketId: string, status: 'open' | 'pending' | 'closed') => {
    await Promise.resolve();
    return localDataStore.updateSupportStatus(ticketId, status as any);
  },

  createHabit: (habit: { title: string; description?: string; priority: string; userId: string }): { id: string } => {
    const id = uuidv4();
    const newHabit = { id, ...habit };
    // Store habits in localStorage for persistence
    try {
      const habitsKey = 'wegogym_habits_v1';
      const existing = localStorage.getItem(habitsKey);
      const habits = existing ? JSON.parse(existing) : [];
      habits.push(newHabit);
      localStorage.setItem(habitsKey, JSON.stringify(habits));
    } catch (e) {
      console.warn('[apiFallback] Failed to save habit', e);
    }
    return { id };
  },
};
