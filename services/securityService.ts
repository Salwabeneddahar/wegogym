
/**
 * SecurityService
 * Handles sensitive cryptographic operations.
 * In a real production app, this would use a more intensive library like Argon2 or BCrypt via WASM.
 * For this client-side demo, we use a consistent hashing simulation that prepares the app for a backend.
 */
export const securityService = {
  /**
   * Hashes a plain text password.
   * Simulates the transformation before storage to ensure no plain text is ever saved.
   */
  hashPassword: async (password: string): Promise<string> => {
    // Simulated hashing (In production: Use subtle crypto or argon2)
    const encoder = new TextEncoder();
    const data = encoder.encode(password + "WEGOGYM_SALT_V5"); // Appending salt
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  /**
   * Compares a plain text password with a stored hash.
   */
  compareHash: async (password: string, hash: string): Promise<boolean> => {
    const inputHash = await securityService.hashPassword(password);
    return inputHash === hash;
  },

  /**
   * Validates password strength according to organizational policies.
   */
  validateStrength: (password: string): string | null => {
    if (password.length < 8) return "Minimum 8 characters required";
    if (!/[A-Z]/.test(password) && !/[a-z]/.test(password)) return "Must contain letters";
    if (!/\d/.test(password)) return "Must contain at least one number";
    return null;
  }
};
