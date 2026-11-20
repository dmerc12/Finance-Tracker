import { useState, useCallback, useMemo, useRef, type FocusEvent, type SubmitEvent } from 'react';
import { createFormHandlers } from '../../utils';

export type FormData = Record<string, unknown>;

export interface ValidationRule {
    field: string;
    validator: (value: unknown, formData: FormData) => string | null;
}

/**
 * Helpers passed as the second argument to {@code onSubmit}.
 * Use them to map API field errors back onto the form;
 * ignore them for simple submits that only need to navigate or toast.
 */
export interface SubmitHelpers<T> {
    setFieldError: (field: keyof T, message: string) => void;
    setFormErrors: (errors: Partial<Record<keyof T, string>>) => void;
}

interface UseFormProps<T> {
    initialValues: T;
    /**
     * Per-field validation rules.
     * Each rule is evaluated independently;
     * the validator receives the field's value and the whole form data,
     * so cross-field checks (passwordConfirm === password, password strength depending on name/email)
     * work without a separate function-form validator.
     */
    validationRules: ValidationRule[];
    /**
     * Submit body. Runs only after validation passes.
     * Return a promise to have {@code handleSubmit} await it.
     * Use the second argument's helpers to surface server-side field errors;
     * throw to have {@code handleSubmit} return {@code false} (the throw is logged)
     */
    onSubmit?: (values: T, helpers: SubmitHelpers<T>) => Promise<void> | void;
}

/**
 * Form state hook for controlled forms.
 *
 * <p>Input handlers come from {@link createFormHandlers} - functional state updaters,
 * so multiple field changes in the same tick all survive React batching.
 *
 * <p>Validation is lazy:
 * a field's error appears after it is blurred (marked touched) or after {@code validateForm} runs,
 * and clears automatically when the field's value becomes valid.
 *
 * <p>{code handleSubmit} owns the cross-cutting submit concerns
 * ({@code preventDefault}, the same-tick double-submit guard,
 * the validation gate, and the {@code isSubmitting} flag),
 * so page hooks only write the {@code onSubmit} body.
 */
export function useForm<T extends object>({
    initialValues,
    validationRules,
    onSubmit,
}: UseFormProps<T>) {
    const [values, setValues] = useState<T>(initialValues);
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
    const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

    const submittingRef = useRef(false);

    // Raw validation result, unaffected by touched/submit state.
    // Used both to derive the visible `errors` map and
    // to expose `isValid` for consumers that need to disable the submit button.
    const validationErrors = useMemo<Partial<Record<keyof T, string>>>(() => {
        const result: Partial<Record<keyof T, string>> = {};
        for (const rule of validationRules) {
            const value = values[rule.field as keyof T];
            const error = rule.validator(value, values as FormData);
            if (error) result[rule.field as keyof T] = error;
        }
        return result;
    }, [values, validationRules]);

    const isValid = useMemo(() => Object.keys(validationErrors).length === 0, [validationErrors]);

    const errors = useMemo<Partial<Record<keyof T, string>>>(() => {
        const result: Partial<Record<keyof T, string>> = {};
        for (const key of Object.keys(validationErrors) as (keyof T)[]) {
            const message = validationErrors[key];
            if (!message) continue;
            if (submitAttempted || touched[key]) {
                result[key] = message;
            }
        }
        // Server errors overlay validation errors:
        // they come from the API and should surface even when client validation passes.
        for (const [field, message] of Object.entries(serverErrors)) {
            result[field as keyof T] = message;
        }
        return result;
    }, [validationErrors, touched, submitAttempted, serverErrors]);

    const { handleInputChange, handleSelectChange, handleCheckboxChange } = useMemo(
        () => createFormHandlers(setValues, setServerErrors),
        []
    );

    const handleBlur = useCallback((e: FocusEvent<HTMLInputElement>) => {
        const key = e.target.name as keyof T;
        setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    }, []);

    const setFieldError = useCallback((field: keyof T, message: string) => {
        setServerErrors((prev) => ({ ...prev, [field]: message }));
    }, []);

    const setErrors = useCallback((next: Partial<Record<keyof T, string>>) => {
        setServerErrors(next as Record<string, string>);
    }, []);

    const validateForm = useCallback(() => {
        setSubmitAttempted(true);
        const allTouched: Partial<Record<keyof T, boolean>> = {};
        for (const key of Object.keys(values) as (keyof T)[]) {
            allTouched[key] = true;
        }
        setTouched(allTouched);
        return Object.keys(validationErrors).length === 0;
    }, [values, validationErrors]);

    const resetForm = useCallback(() => {
        setValues(initialValues);
        setServerErrors({});
        setTouched({});
        setSubmitAttempted(false);
    }, [initialValues]);

    const handleSubmit = useCallback(
        async (e?: SubmitEvent<HTMLFormElement>): Promise<boolean> => {
            e?.preventDefault();
            if (submittingRef.current) return false;
            if (!validateForm()) return false;
            if (!onSubmit) return true;
            submittingRef.current = true;
            setIsSubmitting(true);
            try {
                await onSubmit(values, { setFieldError, setFormErrors: setErrors });
                return true;
            } catch (error) {
                console.error('Form submission error:', error);
                return false;
            } finally {
                submittingRef.current = false;
                setIsSubmitting(false);
            }
        },
        [values, onSubmit, validateForm, setFieldError, setErrors]
    );

    return {
        values,
        setValues,
        isValid,
        isSubmitting,
        touched,
        errors,
        setErrors,
        setFieldError,
        handleInputChange,
        handleSelectChange,
        handleCheckboxChange,
        handleBlur,
        resetForm,
        validateForm,
        handleSubmit,
    };
}
