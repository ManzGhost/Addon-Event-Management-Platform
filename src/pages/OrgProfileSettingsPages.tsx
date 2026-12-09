import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Organization } from '../types/eventhub';
import { ImageUploadField } from '../components/CommonUI';

function DeleteOrganizationAccountSection() {
  const navigate = useNavigate();
  const { organization, logoutOrganization, pushToast } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  function openDialog() {
    setPassword('');
    setError('');
    setModalOpen(true);
  }

  function closeDialog() {
    if (deleting) return;
    setModalOpen(false);
    setPassword('');
    setError('');
  }

  async function handleConfirmDelete(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Please enter your password to confirm account deletion.');
      return;
    }
    setDeleting(true);
    try {
      const res = await apiRequest<{ deleted: boolean; message?: string }>('/organizations/account', {
        method: 'DELETE',
        auth: 'org',
        body: { password },
      });
      setPassword('');
      setModalOpen(false);
      logoutOrganization();
      pushToast(
        'success',
        res.message || 'Your organization account and all associated data have been permanently deleted.'
      );
      navigate('/login', { replace: true, state: { accountDeleted: true } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete account. Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <section className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/70 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-red-700 dark:text-red-400">
              Delete Organization Account
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Permanently delete <span className="font-semibold text-slate-900 dark:text-slate-100">{organization?.organizationName}</span> and all associated data, including your events, landing pages, custom registration forms, ticket categories, and participant registrations. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={openDialog}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-dialog-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                <h3
                  id="delete-account-dialog-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Confirm Account Deletion
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                disabled={deleting}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-50"
                aria-label="Close delete account confirmation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                You are about to permanently delete <span className="font-semibold text-slate-900 dark:text-slate-100">{organization?.organizationName}</span> ({organization?.email}).
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3 leading-relaxed">
                All events, landing pages, registration forms, ticket categories, and participant registrations belonging to this organization will be permanently erased, and all active sessions will be signed out immediately.
              </p>
            </div>

            {error && (
              <div
                className="mt-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg"
                role="alert"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleConfirmDelete} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="delete-account-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Enter your password to confirm
                </label>
                <input
                  id="delete-account-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={deleting}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || !password}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 transition-colors"
                >
                  {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {deleting ? 'Deleting...' : 'Permanently Delete Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function OrgProfilePage() {
  const { organization, updateOrganizationState, pushToast } = useAuth();
  const [organizationName, setOrganizationName] = useState(organization?.organizationName || '');
  const [phone, setPhone] = useState(organization?.phone || '');
  const [logo, setLogo] = useState(organization?.logo || '');
  const [description, setDescription] = useState(organization?.description || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ organization: Organization }>('/organizations/profile', { auth: 'org' })
      .then((data) => {
        updateOrganizationState(data.organization);
        setOrganizationName(data.organization.organizationName);
        setPhone(data.organization.phone);
        setLogo(data.organization.logo);
        setDescription(data.organization.description);
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await apiRequest<{ organization: Organization }>('/organizations/profile', {
        method: 'PUT',
        auth: 'org',
        body: { organizationName, phone, logo, description },
      });
      updateOrganizationState(data.organization);
      pushToast('success', 'Organization profile updated.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Organization Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Keep your brand identity and contact details current across all public event pages.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Organization Name</label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Account Email</label>
            <input
              type="email"
              disabled
              value={organization?.email || ''}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Phone Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        <ImageUploadField
          label="Organization Logo"
          value={logo}
          onChange={setLogo}
          mode="upload"
          aspect="square"
        />

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">About Organization</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Profile Changes
          </button>
        </div>
      </form>

      <DeleteOrganizationAccountSection />
    </div>
  );
}

export function OrgSettingsPage() {
  const { organization, pushToast } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      pushToast('error', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast('error', 'New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/organizations/password', {
        method: 'PUT',
        auth: 'org',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      pushToast('success', 'Account password updated.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Workspace Settings</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your organization security credentials and workspace details.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 text-sm">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Workspace Summary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Organization ID</p>
            <p className="font-mono text-xs text-slate-800 dark:text-slate-200 mt-1">{organization?._id}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Account Status</p>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">{organization?.status}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handlePasswordUpdate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Change Password</h2>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 inline-flex items-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Update Password
        </button>
      </form>

      <DeleteOrganizationAccountSection />
    </div>
  );
}
