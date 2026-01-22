import { SystemSetting, SettingGroup } from '../types';

const DEFAULT_SETTINGS: SystemSetting[] = [
  // SYSTEM
  { key: 'app.name', label: 'Application Name', value: 'WegoGym', type: 'string', group: 'System', description: 'Primary branding label.', updatedAt: new Date().toISOString() },
  { key: 'app.mode', label: 'Operation Mode', value: 'live', type: 'string', group: 'System', description: 'Switch between "live" and "maintenance" modes.', updatedAt: new Date().toISOString() },
  { key: 'app.maintenance_message', label: 'Maintenance Protocol Message', value: 'The neural link is currently under maintenance. Estimated uptime: T-minus 2 hours.', type: 'string', group: 'System', description: 'Broadcast message shown during maintenance.', updatedAt: new Date().toISOString() },
  { key: 'app.estimated_uptime', label: 'Estimated Uptime', value: '2 hours', type: 'string', group: 'System', description: 'User-facing estimation of when the platform will return online.', updatedAt: new Date().toISOString() },
  
  // FEATURES
  { key: 'feature.ai_coach', label: 'Neural AI Coach', value: true, type: 'boolean', group: 'Features', description: 'Enable real-time vision coaching.', updatedAt: new Date().toISOString() },
  { key: 'feature.community', label: 'Collective Community', value: true, type: 'boolean', group: 'Features', description: 'Enable community feed and interaction.', updatedAt: new Date().toISOString() },
  { key: 'feature.meal_scan', label: 'AI Nutrient Scanner', value: true, type: 'boolean', group: 'Features', description: 'Enable photo-based meal analysis.', updatedAt: new Date().toISOString() },

  // NOTIFICATIONS
  { key: 'notifications.enabled', label: 'Global Notifications', value: true, type: 'boolean', group: 'Notifications', description: 'Master switch for all system alerts.', updatedAt: new Date().toISOString() },
  { key: 'notifications.email.enabled', label: 'Email Relay', value: true, type: 'boolean', group: 'Notifications', description: 'Allow system messages via email.', updatedAt: new Date().toISOString() },
  { key: 'notifications.from_email', label: 'Relay Identity', value: 'core@wegogym.ai', type: 'string', group: 'Notifications', description: 'Email address used for dispatching alerts.', updatedAt: new Date().toISOString() },
  { key: 'notifications.rate_limit_per_min', label: 'Rate Limit', value: 10, type: 'number', group: 'Notifications', description: 'Maximum notifications per minute per node.', updatedAt: new Date().toISOString() },

  // LOCALIZATION
  { key: 'localization.default_language', label: 'Core Language', value: 'en', type: 'string', group: 'Localization', description: 'Default language for new identities.', updatedAt: new Date().toISOString() },
  { key: 'localization.supported_languages', label: 'Supported Lexicons', value: ['en', 'ru', 'zh'], type: 'json', group: 'Localization', description: 'Array of active language codes.', updatedAt: new Date().toISOString() },

  // THEME
  { key: 'theme.default', label: 'Neural Theme Default', value: 'light', type: 'string', group: 'Theme', description: 'Default interface mode (light/dark).', updatedAt: new Date().toISOString() },
  { key: 'theme.allow_user_override', label: 'Allow Bio-Override', value: true, type: 'boolean', group: 'Theme', description: 'Users can set their own preferred theme.', updatedAt: new Date().toISOString() },
];

// In-memory only implementation (persistence moved to backend later).
let settingsCache: SystemSetting[] | null = null;

export const systemSettingsService = {
  getSettings: (): SystemSetting[] => {
    if (!settingsCache) settingsCache = DEFAULT_SETTINGS.slice();
    return settingsCache;
  },

  getSettingsByGroup: (group: SettingGroup): SystemSetting[] => {
    return systemSettingsService.getSettings().filter(s => s.group === group);
  },

  updateSettings: (updates: SystemSetting[], adminId: string): SystemSetting[] => {
    const all = systemSettingsService.getSettings();
    const now = new Date().toISOString();
    const updated = all.map(s => {
      const match = updates.find(u => u.key === s.key);
      if (match) return { ...s, value: match.value, updatedAt: now, updatedBy: adminId };
      return s;
    });
    settingsCache = updated;
    return updated;
  },

  getVal: (key: string): any => {
    const found = systemSettingsService.getSettings().find(s => s.key === key);
    return found ? found.value : null;
  }
};