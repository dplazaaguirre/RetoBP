
import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';

export function getTodayDate(): string {

  const today = new Date();

  const year = today.getFullYear();

  const month = String(
    today.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    today.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function addOneYear(value: string): string {

  if (!value) {
    return '';
  }

  const [year, month, day] =
    value.split('-').map(Number);

  const nextYear = year + 1;

  const lastDay = new Date(
    nextYear,
    month,
    0
  ).getDate();

  const validDay = Math.min(day, lastDay);

  return `${nextYear}-${String(month).padStart(2, '0')}-${String(validDay).padStart(2, '0')}`;
}

export const releaseDateValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  const value = control.value as string;

  if (!value) {
    return null;
  }

  return value < getTodayDate()
    ? { invalidReleaseDate: true }
    : null;
};

export const revisionDateValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  const release = control.get('date_release')?.value;
  const revision = control.get('date_revision')?.value;

  if (!release || !revision) {
    return null;
  }

  return revision === addOneYear(release)
    ? null
    : { invalidRevisionDate: true };
};
