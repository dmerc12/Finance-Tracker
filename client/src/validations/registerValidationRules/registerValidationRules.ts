import type { RegisterRequest } from '../../types';
import type { ValidationRule } from '../../hooks';
import { getPasswordStrength } from '../../utils';

/**
 * Validation rules for the register form.
 *
 * <p>The password rule calls {@link getPasswordStrength}, which factors in the user's first name,
 * last name, and email to reject passwords that contain or resemble the user's own identity.
 * That is the reason the validator reads three other fields off {@code FormData}
 * rather than only its own value.
 */
export const registerValidationRules: ValidationRule[] = [
    {
        field: 'firstName',
        validator: (value) => {
            if (!value || typeof value !== 'string') return 'First name is required';
            if (value.length > 100) return 'First name must be 100 characters or fewer';
            return null;
        },
    },
    {
        field: 'lastName',
        validator: (value) => {
            if (!value || typeof value !== 'string') return 'Last name is required';
            if (value.length > 100) return 'Last name must be 100 characters or fewer';
            return null;
        },
    },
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
        validator: (value, formData) => {
            if (!value || typeof value !== 'string') return 'Password is required';
            const v = formData as Partial<RegisterRequest>;
            const strength = getPasswordStrength(
                value,
                (v.firstName as string) ?? '',
                (v.lastName as string) ?? '',
                (v.email as string) ?? ''
            );
            if (strength < 6) return "Password doesn't meet the requirements yet";
            return null;
        },
    },
    {
        field: 'passwordConfirm',
        validator: (value, formData) => {
            if (!value || typeof value !== 'string') return 'Please confirm your password';
            if ((formData as Partial<RegisterRequest>).password !== value) {
                return 'Passwords do not match';
            }
            return null;
        },
    },
];
