const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

let orgTokenMemory: string | null = null;
let adminTokenMemory: string | null = null;

export function setOrgToken(token: string | null): void {
  orgTokenMemory = token;
}

export function getOrgToken(): string | null {
  return orgTokenMemory;
}

export function setAdminToken(token: string | null): void {
  adminTokenMemory = token;
}

export function getAdminToken(): string | null {
  return adminTokenMemory;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: 'org' | 'admin' | 'none';
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = 'none' } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth === 'org' && orgTokenMemory) {
    headers.Authorization = `Bearer ${orgTokenMemory}`;
  } else if (auth === 'admin' && adminTokenMemory) {
    headers.Authorization = `Bearer ${adminTokenMemory}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let parsed: any = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { error: text };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      parsed?.error || `Request failed with status ${response.status}`,
      response.status,
      parsed?.fieldErrors
    );
  }

  return parsed as T;
}

export async function downloadAuthenticatedCsv(path: string, filename: string): Promise<void> {
  const headers: Record<string, string> = {};
  if (orgTokenMemory) {
    headers.Authorization = `Bearer ${orgTokenMemory}`;
  }
  const response = await fetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    throw new ApiError('Failed to export participant CSV.', response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File, isPublic = false): Promise<string> {
  const dataUrl = await fileToDataUrl(file);
  const res = await apiRequest<{ url: string }>(isPublic ? '/public/uploads' : '/uploads', {
    method: 'POST',
    auth: isPublic ? 'none' : 'org',
    body: { dataUrl },
  });
  return res.url;
}
