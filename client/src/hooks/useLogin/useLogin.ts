import { type AppDispatch, type RootState, login, fetchCurrentUser } from '../../store';
import { useState, useCallback, type ChangeEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { loginValidationRules } from '../../validations';
import { type SubmitHelpers, useForm } from '../useForm';
import { useDispatch, useSelector } from 'react-redux';
import { type LoginRequest } from '../../types';
import { toast } from 'sonner';

type LoginErrors = Partial<Record<keyof LoginRequest, string>> & {
    general?: string;
};

/**
 * Orchestrates the login form: validation, submission, error handling,
 * post-login identity population, and redirect.
 *
 * <p>On success the {@code login} thunk is awaited, then {@code fetchCurrentUser}
 * is also awaited so that {@code userSlice.currentUser} is populated before {@code navigate} runs.
 * If we navigated first, the protected-route guard would see {@code isAuthenticated: true} but a
 * null {@code currentUser} (fetch still pending) and bounce the user straight back to {@code /login}
 * <p>The user is redirected to {@code location.state.from} if a guard sent them here,
 * otherwise to {@code /}.
 */
export default function useLogin() {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const location = useLocation();
    const { isLoading } = useSelector((state: RootState) => state.auth);
    const [generalError, setGeneralError] = useState<string>('');

    const onSubmit = async (
        values: LoginRequest,
        { setFormErrors }: SubmitHelpers<LoginRequest>
    ) => {
        setGeneralError('');
        try {
            await dispatch(login(values)).unwrap();
            await dispatch(fetchCurrentUser()).unwrap();
            toast.success('Welcome back!');
            const from = (location.state as { from?: string } | null)?.from ?? '/';
            navigate(from, { replace: true });
        } catch (error: unknown) {
            const rejected = error as {
                message: string;
                fieldErrors?: Record<string, string>;
            };
            const fieldErrors = rejected.fieldErrors ?? {};
            if (Object.keys(fieldErrors).length > 0) {
                setFormErrors(fieldErrors as Partial<Record<keyof LoginRequest, string>>);
            } else {
                const message = rejected.message || 'Login failed';
                setGeneralError(message);
                toast.error('Login failed', { description: message });
            }
        }
    };

    const { values, errors, isValid, handleInputChange, handleBlur, handleSubmit } =
        useForm<LoginRequest>({
            initialValues: {
                email: '',
                password: '',
            },
            validationRules: loginValidationRules,
            onSubmit,
        });

    const handleChange = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            setGeneralError('');
            handleInputChange(e);
        },
        [handleInputChange]
    );

    const combinedErrors: LoginErrors = { ...errors, general: generalError };

    return {
        values,
        errors: combinedErrors,
        isLoading,
        handleSubmit,
        handleChange,
        handleBlur,
        isFormValid: isValid,
    };
}
