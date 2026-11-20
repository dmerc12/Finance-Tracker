import type { Dispatch, SetStateAction, ChangeEvent } from 'react';

export interface FormHandlers {
    handleInputChange: (e: ChangeEvent<HTMLInputElement>) => void;
    handleSelectChange: (e: ChangeEvent<HTMLSelectElement>) => void;
    handleCheckboxChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export const createFormHandlers = <T>(
    setFormData: Dispatch<SetStateAction<T>>,
    setFormErrors: Dispatch<SetStateAction<Record<string, string>>>
): FormHandlers => {
    const handleChange = (name: string, value: string | number | boolean) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        setFormErrors((prev) => {
            const newErrors = { ...prev };
            delete newErrors[name];
            return newErrors;
        });
    };

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        handleChange(e.target.name, e.target.value);
    };

    const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
        handleChange(e.target.name, e.target.value);
    };

    const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>) => {
        handleChange(e.target.name, e.target.checked);
    };

    return { handleInputChange, handleSelectChange, handleCheckboxChange };
};
