import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Group-level validator: makes sure two controls hold the same value. */
export const matchFields = (source: string, target: string): ValidatorFn => {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(source);
    const b = group.get(target);
    if (!a || !b) return null;

    if (b.errors && !b.errors['mismatch']) return null;

    if (a.value !== b.value) {
      b.setErrors({ ...(b.errors || {}), mismatch: true });
      return { mismatch: true };
    }

    if (b.errors) {
      const { mismatch, ...rest } = b.errors;
      b.setErrors(Object.keys(rest).length ? rest : null);
    }
    return null;
  };
};

/** Rejects values made only of whitespace. */
export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (typeof value !== 'string') return null;
  return value.trim().length === 0 && value.length > 0 ? { blank: true } : null;
};

/** Password must contain at least one letter and one digit. */
export const strongPassword: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: string = control.value || '';
  if (!value) return null;
  const hasLetter = /[A-Za-z]/.test(value);
  const hasNumber = /\d/.test(value);
  return hasLetter && hasNumber ? null : { weak: true };
};
