import { createFormHandlers } from './handleChange';
import { describe, it, expect, vi } from 'vitest';
import type { ChangeEvent } from 'react';

const inputEvent = (name: string, value: string) =>
    ({ target: { name, value } }) as unknown as ChangeEvent<HTMLInputElement>;

const selectEvent = (name: string, value: string) =>
    ({ target: { name, value } }) as unknown as ChangeEvent<HTMLSelectElement>;

const checkboxEvent = (name: string, checked: boolean) =>
    ({ target: { name, checked } }) as unknown as ChangeEvent<HTMLInputElement>;

type FormState = Record<string, unknown>;
type ErrorState = Record<string, string>;

const build = () => {
    const setFormData = vi.fn();
    const setFormErrors = vi.fn();
    const handlers = createFormHandlers<FormState>(setFormData, setFormErrors);
    return { setFormData, setFormErrors, handlers };
};

const applyFormUpdater = (mock: ReturnType<typeof vi.fn>, prev: FormState) => {
    const updater = mock.mock.calls[0][0] as (p: FormState) => FormState;
    return updater(prev);
};

const applyErrorUpdater = (mock: ReturnType<typeof vi.fn>, prev: ErrorState) => {
    const updater = mock.mock.calls[0][0] as (p: ErrorState) => ErrorState;
    return updater(prev);
};

describe('createFormHandlers', () => {
    describe('handleInputChange', () => {
        it('writes the event value to the field named by the event target', () => {
            const { setFormData, handlers } = build();
            handlers.handleInputChange(inputEvent('email', 'test@example.com'));
            expect(setFormData).toHaveBeenCalledTimes(1);
            expect(applyFormUpdater(setFormData, { name: 'existing', email: '' })).toEqual({
                name: 'existing',
                email: 'test@example.com',
            });
        });

        it('clears the error keyed by the changed field', () => {
            const { setFormErrors, handlers } = build();
            handlers.handleInputChange(inputEvent('email', 'test@example.com'));
            expect(setFormErrors).toHaveBeenCalledTimes(1);
            expect(
                applyErrorUpdater(setFormErrors, { email: 'Invalid format', password: 'Required' })
            ).toEqual({
                password: 'Required',
            });
        });

        it('leaves other form fields unchanged', () => {
            const { setFormData, handlers } = build();
            handlers.handleInputChange(inputEvent('firstName', 'Ada'));
            expect(
                applyFormUpdater(setFormData, {
                    firstName: '',
                    lastName: 'Lovelace',
                    email: 'ada@example.com',
                })
            ).toEqual({
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'ada@example.com',
            });
        });

        it('adds a new field when the name is not present in the current state', () => {
            const { setFormData, handlers } = build();
            handlers.handleInputChange(inputEvent('newField', 'value'));
            expect(applyFormUpdater(setFormData, {})).toEqual({
                newField: 'value',
            });
        });

        it('is a no-op on errors when the changed field has no existing error', () => {
            const { setFormErrors, handlers } = build();
            handlers.handleInputChange(inputEvent('email', 'test@example.com'));
            expect(applyErrorUpdater(setFormErrors, { password: 'Required' })).toEqual({
                password: 'Required',
            });
        });
    });

    describe('handleSelectChange', () => {
        it('writes the event value to the field and clears its error', () => {
            const { setFormData, setFormErrors, handlers } = build();
            handlers.handleSelectChange(selectEvent('role', 'ROLE_ADMIN'));
            expect(applyFormUpdater(setFormData, { role: 'ROLE_USER' })).toEqual({
                role: 'ROLE_ADMIN',
            });
            expect(applyErrorUpdater(setFormErrors, { role: 'Required' })).toEqual({});
        });
    });

    describe('handleCheckboxChange', () => {
        it('writes the boolean checked value to the field', () => {
            const { setFormData, handlers } = build();
            handlers.handleCheckboxChange(checkboxEvent('enabled', true));
            expect(applyFormUpdater(setFormData, { enabled: false })).toEqual({ enabled: true });
        });

        it('uses checked, not value, so the "on" string browsers submit is ignored', () => {
            const { setFormData, handlers } = build();
            handlers.handleCheckboxChange({
                target: { name: 'enabled', checked: true, value: 'on' },
            } as unknown as ChangeEvent<HTMLInputElement>);
            const result = applyFormUpdater(setFormData, {});
            expect(result.enabled).toBe(true);
            expect(result.enabled).not.toBe('on');
        });

        it('preserves false as a boolean rather than a falsy string', () => {
            const { setFormData, handlers } = build();
            handlers.handleCheckboxChange(checkboxEvent('enabled', false));
            const result = applyFormUpdater(setFormData, { enabled: true });
            expect(result.enabled).toBe(false);
            expect(result.enabled).not.toBe('false');
            expect(result.enabled).not.toBe('');
        });

        it('clears the corresponding error for the changed field', () => {
            const { setFormErrors, handlers } = build();
            handlers.handleCheckboxChange(checkboxEvent('enabled', true));
            expect(applyErrorUpdater(setFormErrors, { enabled: 'Required' })).toEqual({});
        });
    });

    describe('sequential updates', () => {
        it('preserves prior changes when the same handler is called repeatedly', () => {
            const { setFormData, handlers } = build();
            handlers.handleInputChange(inputEvent('firstName', 'Ada'));
            handlers.handleInputChange(inputEvent('lastName', 'Lovelace'));
            const afterFirst = applyFormUpdater(setFormData, {});
            const updater2 = setFormData.mock.calls[1][0] as (p: FormState) => FormState;
            expect(updater2(afterFirst)).toEqual({
                firstName: 'Ada',
                lastName: 'Lovelace',
            });
        });
    });
});
