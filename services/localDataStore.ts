// Unified Local Data Store for WegoGym (local-only mode)
// This module provides a single source of truth for all users, subscriptions, and admin-visible entities.
// All client and admin actions must read/write through this store to guarantee instant synchronization.
// Data is persisted in localStorage and cached in-memory for performance.

import { User, SubscriptionPlan } from '../types';

const USERS_KEY = 'wegogym_remote_users_v5';
const SUBSCRIPTIONS_KEY = 'wegogym_subscriptions_v1';

let usersCache: User[] | null = null;
let subscriptionsCache: Record<string, SubscriptionPlan> | null = null;

// --- Live Sync Event System ---
// Browser-only event bus so UI/admin panels can react to local-only changes without polling.
function emitChange(type: 'users' | 'subscriptions' | 'support', payload?: any) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('localDataStoreChange', { detail: { type, payload } }));
  }
}

function loadUsers(): User[] {
  if (usersCache) return usersCache;
  const raw = localStorage.getItem(USERS_KEY);
  usersCache = raw ? JSON.parse(raw) : [];
  return usersCache;
}

function saveUsers(users: User[]) {
  usersCache = users;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  emitChange('users', users);
}

function loadSubscriptions(): Record<string, SubscriptionPlan> {
  if (subscriptionsCache) return subscriptionsCache;
  const raw = localStorage.getItem(SUBSCRIPTIONS_KEY);
  subscriptionsCache = raw ? JSON.parse(raw) : {};
  return subscriptionsCache;
}

function saveSubscriptions(subs: Record<string, SubscriptionPlan>) {
  subscriptionsCache = subs;
  localStorage.setItem(SUBSCRIPTIONS_KEY, JSON.stringify(subs));
  emitChange('subscriptions', subs);
}

export const localDataStore = {
  // USERS
  getUsers(): User[] {
    return loadUsers();
  },
  getUserById(id: string): User | undefined {
    return loadUsers().find(u => u.id === id);
  },
  addUser(user: User) {
    const users = loadUsers();
    users.push(user);
    saveUsers(users);
  },
  updateUser(id: string, updates: Partial<User>) {
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...updates };
      saveUsers(users);
    }
  },
  // SUBSCRIPTIONS
  getSubscription(userId: string): SubscriptionPlan {
    const subs = loadSubscriptions();
    return subs[userId] || 'Free';
  },
  setSubscription(userId: string, plan: SubscriptionPlan) {
    const subs = loadSubscriptions();
    subs[userId] = plan;
    saveSubscriptions(subs);
  },
  // --- Live Sync API ---
  subscribe(callback: (type: 'users' | 'subscriptions' | 'support', payload: any) => void) {
    if (typeof window === 'undefined') return () => {};
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.type) callback(detail.type, detail.payload);
    };
    window.addEventListener('localDataStoreChange', handler);
    return () => window.removeEventListener('localDataStoreChange', handler);
  },
  // --- Support Tickets (shared in-memory + persisted) ---
  getSupportTickets(): any[] {
    try {
      const raw = localStorage.getItem('wegogym_support_tickets_v1');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },
  getSupportTicketById(id: string) {
    return this.getSupportTickets().find((t: any) => t.id === id);
  },
  createSupportTicket(ticket: { subject: string; userEmail: string; message?: string; userId?: string }) {
    const tickets = this.getSupportTickets();
    const id = `ticket-${Date.now()}-${Math.floor(Math.random()*10000)}`;
    const t = Object.assign({ id, status: 'open', createdAt: new Date().toISOString() }, ticket, { messages: [] });
    tickets.unshift(t);
    localStorage.setItem('wegogym_support_tickets_v1', JSON.stringify(tickets));
    emitChange('support', { action: 'created', ticket: t });
    return t;
  },
  postSupportMessage(ticketId: string, message: { from: string; content: string; fromRole?: string }) {
    const tickets = this.getSupportTickets();
    const idx = tickets.findIndex((x: any) => x.id === ticketId);
    if (idx === -1) throw new Error('Ticket not found');
    const msg = Object.assign({ id: `m-${Date.now()}-${Math.floor(Math.random()*10000)}`, createdAt: new Date().toISOString() }, message);
    tickets[idx].messages = tickets[idx].messages || [];
    tickets[idx].messages.push(msg);
    localStorage.setItem('wegogym_support_tickets_v1', JSON.stringify(tickets));
    emitChange('support', { action: 'message_posted', ticketId, message: msg });
    return msg;
  },
  updateSupportStatus(ticketId: string, status: 'open' | 'pending' | 'closed') {
    const tickets = this.getSupportTickets();
    const idx = tickets.findIndex((x: any) => x.id === ticketId);
    if (idx === -1) throw new Error('Ticket not found');
    tickets[idx].status = status;
    localStorage.setItem('wegogym_support_tickets_v1', JSON.stringify(tickets));
    emitChange('support', { action: 'status_changed', ticketId, status });
    return tickets[idx];
  },
  // ENTITY EXTENSION: Add more entity types here as needed
};

/**
 * Documentation:
 * - All user registration, login, profile updates, and subscription changes must use localDataStore.
 * - Admin services/controllers must read/write users and subscriptions via localDataStore.
 * - This guarantees instant synchronization and persistence in local-only mode.
 */
