import { HttpErrorResponse } from '@angular/common/http';

/** The API answers with a plain text message, or with ProblemDetails when model binding fails. */
export function apiErrorMessage(error: HttpErrorResponse, fallback: string): string {
  if (error.status === 400 || error.status === 404) {
    if (typeof error.error === 'string' && error.error) return error.error;

    const errors = error.error?.errors;
    if (errors) return Object.values<string[]>(errors).flat().join(' ');
  }
  return fallback;
}
