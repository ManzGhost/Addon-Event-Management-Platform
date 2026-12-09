import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AdminDocument, Organization } from '../types/eventhub';
import { setAdminToken, setOrgToken } from '../services/api';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AuthContextValue {
  organization: Organization | null;
  orgToken: string | null;
  admin: AdminDocument | null;
  adminToken: string | null;
  loginOrganization: (token: string, org: Organization) => void;
  updateOrganizationState: (org: Organization) => void;
  logoutOrganization: () => void;
  loginAdmin: (token: string, admin: AdminDocument) => void;
  logoutAdmin: () => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [orgToken, setOrgTokenState] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminDocument | null>(null);
  const [adminToken, setAdminTokenState] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const loginOrganization = useCallback((token: string, org: Organization) => {
    setOrgToken(token);
    setOrgTokenState(token);
    setOrganization(org);
  }, []);

  const updateOrganizationState = useCallback((org: Organization) => {
    setOrganization(org);
  }, []);

  const logoutOrganization = useCallback(() => {
    setOrgToken(null);
    setOrgTokenState(null);
    setOrganization(null);
  }, []);

  const loginAdmin = useCallback((token: string, adminDoc: AdminDocument) => {
    setAdminToken(token);
    setAdminTokenState(token);
    setAdmin(adminDoc);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminTokenState(null);
    setAdmin(null);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        organization,
        orgToken,
        admin,
        adminToken,
        loginOrganization,
        updateOrganizationState,
        logoutOrganization,
        loginAdmin,
        logoutAdmin,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
