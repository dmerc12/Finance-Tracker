import { registerValidationRules } from './registerValidationRules';
import type { RegisterRequest } from '../../types';
import { describe, it, expect } from 'vitest';

const applyRules = (values: Partial<RegisterRequest>) => {
    const errors: Partial<Record<keyof RegisterRequest, string>> = {};
    for (const rule of registerValidationRules) {
        const error = rule.validator(values[rule.field as keyof RegisterRequest], values);
        if (error) errors[rule.field as keyof RegisterRequest] = error;
    }
    return errors;
};

describe('registerValidationRules', () => {
    const validValues = {
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        password: 'Pass123!',
        passwordConfirm: 'Pass123!',
    };

    it('returns empty object for valid input', () => {
        expect(applyRules(validValues)).toEqual({});
    });

    it('requires first name', () => {
        expect(applyRules({ ...validValues, firstName: '' })).toHaveProperty('firstName');
    });

    it('limits first name length', () => {
        expect(applyRules({ ...validValues, firstName: 'a'.repeat(101) })).toHaveProperty(
            'firstName'
        );
    });

    it('requires last name', () => {
        expect(applyRules({ ...validValues, lastName: '' })).toHaveProperty('lastName');
    });

    it('limits last name length', () => {
        expect(applyRules({ ...validValues, lastName: 'a'.repeat(101) })).toHaveProperty(
            'lastName'
        );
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

    it('password requires capital letter', () => {
        expect(applyRules({ ...validValues, password: 'pass123!' })).toHaveProperty('password');
    });

    it('password requires lowercase letter', () => {
        expect(applyRules({ ...validValues, password: 'PASS123!' })).toHaveProperty('password');
    });

    it('password requires digit', () => {
        expect(applyRules({ ...validValues, password: 'Password!' })).toHaveProperty('password');
    });

    it('password requires special character', () => {
        expect(applyRules({ ...validValues, password: 'Password123' })).toHaveProperty('password');
    });

    it('checks password is not similar to first name', () => {
        expect(applyRules({ ...validValues, password: 'Joh123!$' })).toHaveProperty('password');
    });

    it('checks password is not similar to last name', () => {
        expect(applyRules({ ...validValues, password: 'Doe123!$' })).toHaveProperty('password');
    });

    it('checks password is not similar to email', () => {
        expect(applyRules({ ...validValues, password: 'Tes123!$' })).toHaveProperty('password');
    });

    it('requires password confirmation', () => {
        expect(applyRules({ ...validValues, passwordConfirm: '' })).toHaveProperty(
            'passwordConfirm'
        );
    });

    it('checks password match', () => {
        expect(applyRules({ ...validValues, passwordConfirm: 'Other123!' })).toHaveProperty(
            'passwordConfirm'
        );
    });
});
