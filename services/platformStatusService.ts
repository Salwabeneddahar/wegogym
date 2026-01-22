/**
 * Platform Status Service
 * Manages the global availability of the platform.
 * Single Source of Truth for Maintenance Mode.
 */

export interface PlatformStatus {
  isOnline: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  lastUpdated: string;
}

const STORAGE_KEY = 'platformStatus';

const DEFAULT_STATUS: PlatformStatus = {
  isOnline: true,
  maintenanceTitle: "We’ll be back soon",
  maintenanceMessage: "The platform is currently under maintenance. Our engineers are optimizing the neural link.",
  lastUpdated: new Date().toISOString()
};

export const platformStatusService = {
  getStatus: (): PlatformStatus => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATUS));
      return DEFAULT_STATUS;
    }
    return JSON.parse(stored);
  },

  updateStatus: (updates: Partial<PlatformStatus>) => {
    const current = platformStatusService.getStatus();
    const updated = {
      ...current,
      ...updates,
      lastUpdated: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    
    // Pulse event for live UI updates
    window.dispatchEvent(new CustomEvent('platform_status_changed', { detail: updated }));
    return updated;
  },

  isOnline: (): boolean => {
    return platformStatusService.getStatus().isOnline;
  }
};
