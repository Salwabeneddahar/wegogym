
import { User } from '../types';
import { apiService } from './apiService';
import { securityService } from './securityService';

export const authService = {
  /**
   * Verifies if the provided password matches the currently logged-in user.
   */
  verifyCurrentPassword: async (user: User, password: string): Promise<boolean> => {
    return await securityService.compareHash(password, user.passwordHash);
  },

  /**
   * Orchestrates the password update flow.
   */
  updatePassword: async (user: User, currentPass: string, newPass: string): Promise<User> => {
    const isValid = await authService.verifyCurrentPassword(user, currentPass);
    if (!isValid) throw new Error("INVALID_CREDENTIALS");

    const strengthError = securityService.validateStrength(newPass);
    if (strengthError) throw new Error("WEAK_PASSWORD");

    if (currentPass === newPass) throw new Error("SAME_PASSWORD");

    const newHash = await securityService.hashPassword(newPass);
    return await apiService.updateProfile(user.id, { passwordHash: newHash });
  },

  /**
   * Orchestrates the email update flow.
   */
  updateEmail: async (user: User, newEmail: string, password: string): Promise<User> => {
    const isValid = await authService.verifyCurrentPassword(user, password);
    if (!isValid) throw new Error("INVALID_CREDENTIALS");

    // Email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) throw new Error("INVALID_EMAIL");

    // Check for duplicates (simulated API check)
    const allUsers = await apiService.getAllUsers();
    if (allUsers.some(u => u.email === newEmail && u.id !== user.id)) {
      throw new Error("DUPLICATE_EMAIL");
    }

    return await apiService.updateProfile(user.id, { email: newEmail });
  }
};
