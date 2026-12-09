export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedEmail?: string;
}

/**
 * Validates and sanitizes email according to registration requirements:
 * - Valid email format
 * - Trim email
 * - Convert email to lowercase
 * - No spaces in email
 */
export function validateAndSanitizeEmail(email: string): { isValid: boolean; sanitizedEmail: string; error?: string } {
  if (!email || typeof email !== 'string') {
    return { isValid: false, sanitizedEmail: '', error: 'Email is required' };
  }

  const trimmed = email.trim();
  if (/\s/.test(trimmed)) {
    return { isValid: false, sanitizedEmail: '', error: 'Email must not contain any spaces' };
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, sanitizedEmail: '', error: 'Please enter a valid email address' };
  }

  return {
    isValid: true,
    sanitizedEmail: trimmed.toLowerCase(),
  };
}

/**
 * Validates password according to strict security criteria:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export function validatePassword(password: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
    return { isValid: false, errors };
  }

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter (A-Z)');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter (a-z)');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number (0-9)');
  }

  // Special characters
  if (!/[!@#$%^&*(),.?":{}|<>\-_+=[\]\\/`~]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&* etc.)');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
