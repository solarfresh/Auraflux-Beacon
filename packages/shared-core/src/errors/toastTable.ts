import axios from 'axios';

import type { ToastIntent } from '@auraflux/shared-core/stores/toast';

/**
 * The toast table is the only source of user-facing error toast text.
 * Raw backend or transport messages must never be shown to users; callers
 * select a stable code through `meta.toastCode`, or the error is classified
 * into one of the generic `api.*` codes below.
 */
export const toastTable = {
  'projects.load_failed': {
    message: 'Failed to load projects. Please try again.',
    intent: 'danger',
  },
  'projects.create_failed': {
    message: 'Failed to create project. Please try again.',
    intent: 'danger',
  },
  'projects.delete_failed': {
    message: 'Failed to delete project. Please try again.',
    intent: 'danger',
  },
  'providers.load_failed': {
    message: 'Failed to load providers. Please try again.',
    intent: 'danger',
  },
  'providers.save_failed': {
    message: 'Failed to save provider. Please try again.',
    intent: 'danger',
  },
  'api.validation_failed': {
    message: 'Please check the information and try again.',
    intent: 'danger',
  },
  'api.forbidden': {
    message: 'You do not have permission to perform this action.',
    intent: 'danger',
  },
  'api.not_found': {
    message: 'The requested item could not be found.',
    intent: 'danger',
  },
  'api.conflict': {
    message: 'This action conflicts with the current state. Please refresh and try again.',
    intent: 'danger',
  },
  'api.rate_limited': {
    message: 'Too many requests. Please wait and try again.',
    intent: 'danger',
  },
  'api.server_error': {
    message: 'The server could not complete the request. Please try again.',
    intent: 'danger',
  },
  'api.network_error': {
    message: 'Network connection failed. Please check your connection and try again.',
    intent: 'danger',
  },
  'api.timeout': {
    message: 'The request timed out. Please try again.',
    intent: 'danger',
  },
  'api.unknown_error': {
    message: 'Something went wrong. Please try again.',
    intent: 'danger',
  },
} as const satisfies Record<string, { message: string; intent: ToastIntent }>;

export type ToastCode = keyof typeof toastTable;

/** A query/mutation may name a table code, or opt out of the global toast. */
export type ToastCodeMeta = ToastCode | false;

export interface ResolvedToast {
  code: ToastCode;
  message: string;
  intent: ToastIntent;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isToastCode(value: unknown): value is ToastCode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(toastTable, value);
}

export function getHttpStatus(error: unknown): number | undefined {
  if (!isRecord(error)) return undefined;

  const response = error.response;
  if (isRecord(response) && typeof response.status === 'number') {
    return response.status;
  }

  return typeof error.status === 'number' ? error.status : undefined;
}

export function isCanceledError(error: unknown): boolean {
  if (axios.isCancel(error)) return true;
  if (!isRecord(error)) return false;

  return (
    error.name === 'CanceledError' ||
    error.name === 'AbortError' ||
    error.code === 'ERR_CANCELED'
  );
}

function backendToastCode(error: unknown): string | undefined {
  if (!isRecord(error) || !isRecord(error.response) || !isRecord(error.response.data)) {
    return undefined;
  }

  const data = error.response.data;
  for (const field of ['code', 'error_code', 'errorCode']) {
    if (typeof data[field] === 'string') return data[field];
  }

  return undefined;
}

function classifyError(error: unknown): ToastCode {
  const status = getHttpStatus(error);

  if (status !== undefined) {
    if (status === 400 || status === 422) return 'api.validation_failed';
    if (status === 403) return 'api.forbidden';
    if (status === 404) return 'api.not_found';
    if (status === 408) return 'api.timeout';
    if (status === 409) return 'api.conflict';
    if (status === 429) return 'api.rate_limited';
    if (status >= 500) return 'api.server_error';
    return 'api.unknown_error';
  }

  if (isRecord(error)) {
    if (
      error.code === 'ECONNABORTED' ||
      error.name === 'TimeoutError' ||
      (typeof error.message === 'string' && /timeout/i.test(error.message))
    ) {
      return 'api.timeout';
    }

    if (
      error.code === 'ERR_NETWORK' ||
      error.request !== undefined ||
      (typeof error.message === 'string' && /network/i.test(error.message))
    ) {
      return 'api.network_error';
    }
  }

  return 'api.unknown_error';
}

function resolved(code: ToastCode): ResolvedToast {
  return { code, ...toastTable[code] };
}

/**
 * Resolve an error to a toast-table entry, or `null` when no toast should
 * show: the caller opted out with `toastCode: false`, the request was
 * canceled, or the response was HTTP 401 (handled by the login/refresh flow).
 * Backend-provided codes are honored only when they already exist in the
 * table; an unknown backend code resolves to `api.unknown_error` instead of
 * trusting backend text or guessing from the status.
 */
export function resolveToast(error: unknown, toastCode?: unknown): ResolvedToast | null {
  if (toastCode === false) return null;
  if (isCanceledError(error)) return null;
  if (getHttpStatus(error) === 401) return null;

  if (isToastCode(toastCode)) return resolved(toastCode);

  const backendCode = backendToastCode(error);
  if (backendCode !== undefined) {
    return resolved(isToastCode(backendCode) ? backendCode : 'api.unknown_error');
  }

  return resolved(classifyError(error));
}
