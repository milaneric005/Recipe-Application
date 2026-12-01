import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  status: number;
  error: string;
  message: string;
}

export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Unexpected error occurred.';
  }
  if (error.status === 0) {
    return 'Server is not reachable. Please try again later.';
  }
  const body = error.error as Partial<ApiError> | null;
  return body?.message ?? error.message;
}
