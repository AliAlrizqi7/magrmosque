// Security utility for input validation and sanitization

export const InputSanitizer = {
  // Sanitize HTML to prevent XSS
  sanitizeHTML: (input) => {
    if (!input) return '';
    return String(input)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  },

  // Validate email format
  validateEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Validate phone number (basic)
  validatePhone: (phone) => {
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
  },

  // Sanitize URL
  sanitizeURL: (url) => {
    try {
      const parsed = new URL(url);
      // Only allow http and https protocols
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return '';
      }
      return parsed.toString();
    } catch {
      return '';
    }
  },

  // Validate date format
  validateDate: (date) => {
    const d = new Date(date);
    return d instanceof Date && !isNaN(d);
  },

  // Limit string length
  limitLength: (str, maxLength = 1000) => {
    if (!str) return '';
    return String(str).slice(0, maxLength);
  },

  // Remove special characters (for IDs, slugs)
  alphanumericOnly: (str) => {
    if (!str) return '';
    return String(str).replace(/[^a-zA-Z0-9\s\-_]/g, '');
  },

  // Validate number range
  validateNumber: (num, min = -Infinity, max = Infinity) => {
    const n = Number(num);
    return !isNaN(n) && n >= min && n <= max;
  }
};

// Rate limiting helper for client-side
export const RateLimiter = {
  attempts: {},

  check: (key, maxAttempts = 5, windowMs = 60000) => {
    const now = Date.now();
    
    if (!this.attempts[key]) {
      this.attempts[key] = [];
    }

    // Clean old attempts
    this.attempts[key] = this.attempts[key].filter(
      timestamp => now - timestamp < windowMs
    );

    // Check limit
    if (this.attempts[key].length >= maxAttempts) {
      return false;
    }

    // Record attempt
    this.attempts[key].push(now);
    return true;
  },

  reset: (key) => {
    delete this.attempts[key];
  }
};