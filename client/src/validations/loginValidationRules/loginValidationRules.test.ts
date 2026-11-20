import { loginValidationRules } from './loginValidationRules';
import type { LoginRequest } from '../../types';
import { describe, it, expect } from 'vitest';

const applyRules = (values: Partial<LoginRequest>) => {
    const errors: Partial<Record<keyof LoginRequest, string>> = {};
    for (const rule of loginValidationRules) {
        const error = rule.validator(values[rule.field as keyof LoginRequest], values);
        if (error) errors[rule.field as keyof LoginRequest] = error;
    }
    return errors;
};

describe('loginValidationRules', () => {
    const validValues = {
        email: 'test@example.com',
        password: 'anything',
    };

    it('returns empty object for valid input', () => {
        expect(applyRules(validValues)).toEqual({});
    });

    it('requires email', () => {
        expect(applyRules({ ...validValues, email: '' })).toHaveProperty('email');
    });

    it('validates email format', () => {
        expect(applyRules({ ...validValues, email: 'invalid' })).toHaveProperty('email');
    });

    it('requires password', () => {
        expect(applyRules({ ...validValues, password: '' })).toHaveProperty('password');
    });

    it('does not enforce password complexity', () => {
        expect(applyRules({ email: 'a@b.com', password: 'old' })).toEqual({});
    });

    it('returns both errors when both fields are empty', () => {
        const errors = applyRules({ email: '', password: '' });
        expect(errors).toHaveProperty('email');
        expect(errors).toHaveProperty('password');
    });

    it('handles undefined values gracefully', () => {
        const errors = applyRules({});
        expect(errors).toHaveProperty('email');
        expect(errors).toHaveProperty('password');
    });
});
