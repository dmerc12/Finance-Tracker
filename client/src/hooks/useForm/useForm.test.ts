import { type ChangeEvent, type FocusEvent, type SubmitEvent } from 'react';
import { useForm, type ValidationRule } from '../useForm';
import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';

interface TestForm {
    email: string;
    password: string;
}

const initialValues: TestForm = {
    email: '',
    password: '',
};

const requiredRules: ValidationRule[] = [
    { field: 'email', validator: (v) => (v ? null : 'Email is required') },
    { field: 'password', validator: (v) => (v ? null : 'Password is required') },
];

const makeSubmitEvent = () =>
    ({ preventDefault: vi.fn() }) as unknown as SubmitEvent<HTMLFormElement>;

describe('useForm', () => {
    describe('initial state', () => {
        it('should initialize with the given initial values and empty errors', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            expect(result.current.values).toEqual(initialValues);
            expect(result.current.errors).toEqual({});
        });

        it('exposes isValid true when no rules are provided', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            expect(result.current.isValid).toBe(true);
        });

        it('exposes isValid false when required fields are empty', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            expect(result.current.isValid).toBe(false);
        });

        it('does not show errors for untouched fields', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            expect(result.current.errors).toEqual({});
        });
    });

    describe('handleInputChange', () => {
        it('updates values when called', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'test@example.com' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.values.email).toBe('test@example.com');
            expect(result.current.values.password).toBe('');
        });

        it('preserves other fields changed in the same tick', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'a@b.com' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.handleInputChange({
                    target: { name: 'password', value: 'secret' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.values).toEqual({
                email: 'a@b.com',
                password: 'secret',
            });
        });
    });

    describe('isValid', () => {
        it('flips to true as soon as all rules pass', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            expect(result.current.isValid).toBe(false);
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'a@b.com' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.handleInputChange({
                    target: { name: 'password', value: 'x' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.isValid).toBe(true);
        });

        it('is not affected by touched or submit state', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleBlur({
                    target: { name: 'email' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.isValid).toBe(false);
            expect(result.current.touched.email).toBe(true);
        });
    });

    describe('handleBlur', () => {
        it('shows an error after the field is blurred', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleBlur({
                    target: { name: 'email' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.errors.email).toBe('Email is required');
            expect(result.current.errors.password).toBeUndefined();
        });

        it('clears the error as the user types a valid value', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleBlur({
                    target: { name: 'email' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.errors.email).toBe('Email is required');
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'x@y.com' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.errors.email).toBeUndefined();
        });

        it('does not validate untouched fields when a different field changes', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'x' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.errors.password).toBeUndefined();
        });
    });

    describe('cross-field rules', () => {
        interface WithConfirm {
            password: string;
            passwordConfirm: string;
        }

        const confirmRules: ValidationRule[] = [
            {
                field: 'passwordConfirm',
                validator: (value, formData) => {
                    if (!value || typeof value !== 'string') return 'Please confirm your password';
                    if ((formData as Partial<WithConfirm>).password !== value) {
                        return 'Passwords do not match';
                    }
                    return null;
                },
            },
        ];

        it('evaluates the rule against currentFormData', () => {
            const { result } = renderHook(() =>
                useForm<WithConfirm>({
                    initialValues: { password: '', passwordConfirm: '' },
                    validationRules: confirmRules,
                })
            );
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'password', value: 'one' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.handleInputChange({
                    target: { name: 'passwordConfirm', value: 'two' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.handleBlur({
                    target: { name: 'passwordConfirm' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.errors.passwordConfirm).toBe('Passwords do not match');
        });

        it('clears the error when formData converges', () => {
            const { result } = renderHook(() =>
                useForm<WithConfirm>({
                    initialValues: { password: 'one', passwordConfirm: 'two' },
                    validationRules: confirmRules,
                })
            );
            act(() => {
                result.current.handleBlur({
                    target: { name: 'passwordConfirm' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.errors.passwordConfirm).toBe('Passwords do not match');
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'passwordConfirm', value: 'one' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.errors.passwordConfirm).toBeUndefined();
        });
    });

    describe('validateForm', () => {
        it('returns true when valid', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'test@example.com', password: 'string' },
                    validationRules: requiredRules,
                })
            );
            let isValid: boolean;
            act(() => {
                isValid = result.current.validateForm();
            });
            expect(isValid!).toBe(true);
            expect(result.current.errors).toEqual({});
        });

        it('returns false and sets every failing rule', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            let isValid: boolean;
            act(() => {
                isValid = result.current.validateForm();
            });
            expect(isValid!).toBe(false);
            expect(result.current.errors).toEqual({
                email: 'Email is required',
                password: 'Password is required',
            });
        });

        it('marks all fields touched after validateForm', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.validateForm();
            });
            expect(result.current.touched).toEqual({
                email: true,
                password: true,
            });
        });

        it('clears errors after the user fills the form and re-validates', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.validateForm();
            });
            expect(result.current.errors).toEqual({
                email: 'Email is required',
                password: 'Password is required',
            });
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'test@example.com' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.handleInputChange({
                    target: { name: 'password', value: 'secret' },
                } as ChangeEvent<HTMLInputElement>);
            });
            act(() => {
                result.current.validateForm();
            });
            expect(result.current.errors).toEqual({});
        });
    });

    describe('setFieldError / setErrors', () => {
        it('sets a field error with setFieldError', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            act(() => {
                result.current.setFieldError('email', 'Invalid email');
            });
            expect(result.current.errors.email).toBe('Invalid email');
        });

        it('allows direct setting of errors via setErrors', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            act(() => {
                result.current.setErrors({ email: 'Direct error' });
            });
            expect(result.current.errors).toEqual({ email: 'Direct error' });
        });

        it('allows direct setting of values via setValues', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            act(() => {
                result.current.setValues({ email: 'direct@example.com', password: 'direct' });
            });
            expect(result.current.values).toEqual({
                email: 'direct@example.com',
                password: 'direct',
            });
        });

        it('server errors do not affect isValid', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                })
            );
            expect(result.current.isValid).toBe(true);
            act(() => {
                result.current.setFieldError('email', 'Email already registered');
            });
            expect(result.current.isValid).toBe(true);
            expect(result.current.errors.email).toBe('Email already registered');
        });

        it('server errors are cleared when the field changes', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: [] })
            );
            act(() => {
                result.current.setFieldError('email', 'Server said no');
            });
            expect(result.current.errors.email).toBe('Server said no');
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'a@b.com' },
                } as ChangeEvent<HTMLInputElement>);
            });
            expect(result.current.errors.email).toBeUndefined();
        });
    });

    describe('handleSubmit / onSubmit', () => {
        it('does not call onSubmit when validation fails', async () => {
            const onSubmit = vi.fn();
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules, onSubmit })
            );
            const event = makeSubmitEvent();
            let returned: boolean | undefined;
            await act(async () => {
                returned = await result.current.handleSubmit(event);
            });
            expect(event.preventDefault).toHaveBeenCalled();
            expect(returned).toBe(false);
            expect(onSubmit).not.toHaveBeenCalled();
            expect(result.current.errors.email).toBe('Email is required');
            expect(result.current.errors.password).toBe('Password is required');
        });

        it('calls onSubmit with values and helpers when valid', async () => {
            const onSubmit = vi.fn().mockResolvedValue(undefined);
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                    onSubmit,
                })
            );
            const event = makeSubmitEvent();
            let returned: boolean | undefined;
            await act(async () => {
                returned = await result.current.handleSubmit(event);
            });
            expect(returned).toBe(true);
            expect(onSubmit).toHaveBeenCalledTimes(1);
            expect(onSubmit).toHaveBeenCalledWith(
                { email: 'a@b.com', password: 'x' },
                expect.objectContaining({
                    setFieldError: expect.any(Function),
                    setFormErrors: expect.any(Function),
                })
            );
        });

        it('helpers surface as field errors', async () => {
            const onSubmit = vi.fn(async (_values, { setFieldError }) => {
                setFieldError('email', 'Email already taken');
            });
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                    onSubmit,
                })
            );
            await act(async () => {
                await result.current.handleSubmit(makeSubmitEvent());
            });
            expect(result.current.errors.email).toBe('Email already taken');
            expect(result.current.isValid).toBe(true);
        });

        it('toggles isSubmitting during the awaited onSubmit', async () => {
            let resolveSubmit!: () => void;
            const onSubmit = vi.fn(
                () =>
                    new Promise<void>((resolve) => {
                        resolveSubmit = resolve;
                    })
            );
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                    onSubmit,
                })
            );
            let submitPromise!: Promise<boolean>;
            act(() => {
                submitPromise = result.current.handleSubmit(makeSubmitEvent());
            });
            expect(result.current.isSubmitting).toBe(true);
            await act(async () => {
                resolveSubmit();
                await submitPromise;
            });
            expect(result.current.isSubmitting).toBe(false);
        });

        it('returns false and logs when onSubmit throws', async () => {
            const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
            const onSubmit = vi.fn().mockRejectedValue(new Error('API down'));
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                    onSubmit,
                })
            );
            let returned: boolean | undefined;
            await act(async () => {
                returned = await result.current.handleSubmit(makeSubmitEvent());
            });
            expect(returned).toBe(false);
            expect(consoleError).toHaveBeenCalled();
            consoleError.mockRestore();
        });

        it('ignores same-tick double submits', async () => {
            let resolveSubmit!: () => void;
            const onSubmit = vi.fn(
                () => new Promise<void>((resolve) => { resolveSubmit = resolve })
            );
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                    onSubmit,
                })
            );
            let first!: Promise<boolean>;
            let second!: Promise<boolean>;
            act(() => {
                first = result.current.handleSubmit(makeSubmitEvent());
                second = result.current.handleSubmit(makeSubmitEvent());
            });
            expect(onSubmit).toHaveBeenCalledTimes(1);
            await act(async () => {
                resolveSubmit();
                await Promise.all([first, second]);
            });
        });

        it('returns true without calling onSubmit when no onSubmit is provided', async () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({
                    initialValues: { email: 'a@b.com', password: 'x' },
                    validationRules: requiredRules,
                })
            );
            let returned: boolean | undefined;
            await act(async () => {
                returned = await result.current.handleSubmit(makeSubmitEvent());
            });
            expect(returned).toBe(true);
        });
    });

    describe('resetForm', () => {
        it('restores initial values and clears errors and touched', () => {
            const { result } = renderHook(() =>
                useForm<TestForm>({ initialValues, validationRules: requiredRules })
            );
            act(() => {
                result.current.handleInputChange({
                    target: { name: 'email', value: 'a@b.com' },
                } as ChangeEvent<HTMLInputElement>);
                result.current.setFieldError('password', 'Server says no');
                result.current.handleBlur({
                    target: { name: 'email' },
                } as FocusEvent<HTMLInputElement>);
            });
            expect(result.current.values).toEqual({
                email: 'a@b.com',
                password: '',
            });
            expect(result.current.errors).toEqual({ password: 'Server says no' });
            expect(result.current.touched).toEqual({ email: true });
            act(() => {
                result.current.resetForm();
            });
            expect(result.current.values).toEqual(initialValues);
            expect(result.current.errors).toEqual({});
            expect(result.current.touched).toEqual({});
        });
    });
});
