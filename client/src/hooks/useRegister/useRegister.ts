import { type AppDispatch, type RootState, register } from '../../store';
import { useState, useCallback, type ChangeEvent } from 'react';
import { registerValidationRules } from '../../validations';
import { useForm, type SubmitHelpers } from '../useForm';
import { useDispatch, useSelector } from 'react-redux';
import { type RegisterRequest } from '../../types';
import { getPasswordStrength } from '../../utils';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

type RegisterErrors = Partial<Record<keyof RegisterRequest, string>> & {
    general?: string;
};

export default function useRegister() {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const { isLoading } = useSelector((state: RootState) => state.auth);
    const [generalError, setGeneralError] = useState<string>('');

    const onSubmit = async (
        values: RegisterRequest,
        { setFormErrors }: SubmitHelpers<RegisterRequest>
    ) => {
        setGeneralError('');
        try {
            await dispatch(register(values)).unwrap();
            toast.success('Account created!', {
                description: 'Please log in to continue.',
            });
            navigate('/login');
        } catch (error: unknown) {
            const rejected = error as {
                message: string;
                fieldErrors?: Record<string, string>;
            };
            const fieldErrors = rejected.fieldErrors ?? {};
            if (Object.keys(fieldErrors).length > 0) {
                setFormErrors(fieldErrors as Partial<Record<keyof RegisterRequest, string>>);
            } else {
                const message = rejected.message || 'Registration failed';
                setGeneralError(message);
                toast.error('Registration failed', { description: message });
            }
        }
    };

    // Form fields
    const { values, errors, isValid, handleInputChange, handleBlur, handleSubmit } =
        useForm<RegisterRequest>({
            initialValues: {
                email: '',
                firstName: '',
                lastName: '',
                password: '',
                passwordConfirm: '',
            },
            validationRules: registerValidationRules,
            onSubmit,
        });
    const passwordStrength = getPasswordStrength(
        values.password,
        values.firstName,
        values.lastName,
        values.email
    );

    const handleChange = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            setGeneralError('');
            handleInputChange(e);
        },
        [handleInputChange]
    );

    const combinedErrors: RegisterErrors = { ...errors, general: generalError };

    return {
        values,
        errors: combinedErrors,
        passwordStrength,
        isLoading,
        handleSubmit,
        handleChange,
        handleBlur,
        isFormValid: isValid,
    };
}
