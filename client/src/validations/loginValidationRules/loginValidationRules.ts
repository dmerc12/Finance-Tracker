import type { ValidationRule } from '../../hooks';

/**
 * Validation rules for the login form.
 *
 * <p>Password complexity is deliberately not enforced here.
 * A user whose password predates the current registration rules must still be able to login.
 * Only presence checks for email format ar validated.
 */
export const loginValidationRules: ValidationRule[] = [
    {
        field: 'email',
        validator: (value) => {
            if (!value || typeof value !== 'string') return 'Email is required';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                return 'Please enter a valid email address';
            }
            return null;
        },
    },
    {
        field: 'password',
        validator: (value) => {
            if (!value || typeof value !== 'string') return 'Password is required';
            return null;
        },
    },
];
