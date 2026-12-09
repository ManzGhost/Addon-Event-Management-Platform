import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, ExternalLink, Home, Loader2, LogOut, Plus, ShieldAlert, ShieldCheck, Trash2, X } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { AdminDocument, AdminPlatformStats, EventDocument, EventMode, Organization } from '../types/eventhub';
import { ConfirmDialog, StatusText, ThemeToggleButton } from '../components/CommonUI';

interface AdminOrgRow extends Organization {
  eventCount: number;
  registrationCount: number;
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin, pushToast } = useAuth();

  const [checking, setChecking] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ needsBootstrap: boolean }>('/admin/status')
      .then((d) => setNeedsBootstrap(d.needsBootstrap))
      .catch(() => setNeedsBootstrap(false))
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (needsBootstrap && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = needsBootstrap ? '/admin/bootstrap' : '/admin/login';
      const body = needsBootstrap
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const data = await apiRequest<{ token: string; admin: AdminDocument }>(endpoint, {
        method: 'POST',
        body,
      });
      loginAdmin(data.token, data.admin);
      pushToast(
        'success',
        needsBootstrap ? 'Platform administrator initialized and signed in.' : 'Signed in to Admin Console.'
      );
      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <ArrowLeft className="w-4 h-4" />
            Back to EventHub
          </Link>
          <ThemeToggleButton />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Platform Governance
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {checking
              ? 'Loading Admin Console...'
              : needsBootstrap
              ? 'Initialize Platform Admin'
              : 'Administrator Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {needsBootstrap
              ? 'No administrator account is configured yet. Create the initial platform administrator credentials below.'
              : 'Sign in with your dedicated platform administrator credentials.'}
          </p>

          {error && (
            <div className="mt-5 p-3.5 text-sm text-red-700 dark:text-red-200 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg" role="alert">
              {error}
            </div>
          )}

          {!checking && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {needsBootstrap && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Administrator Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Platform Admin"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@eventhub.org"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={needsBootstrap ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsBootstrap ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {needsBootstrap && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {needsBootstrap ? 'Create Admin Account' : 'Sign In to Admin Console'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Hosting events?</span>
            <div className="flex items-center gap-3">
              <Link to="/signup" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                Register Account
              </Link>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <Link to="/login" className="hover:text-slate-900 dark:hover:text-slate-200">
                Org Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { admin, logoutAdmin, pushToast } = useAuth();

  const [tab, setTab] = useState<'organizations' | 'events'>('organizations');
  const [stats, setStats] = useState<AdminPlatformStats | null>(null);
  const [orgs, setOrgs] = useState<AdminOrgRow[]>([]);
  const [events, setEvents] = useState<EventDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [takedownTarget, setTakedownTarget] = useState<EventDocument | null>(null);
  const [takedownReason, setTakedownReason] = useState('Reported for policy review');
  const [deleteTarget, setDeleteTarget] = useState<EventDocument | null>(null);
  const [deleteOrgTarget, setDeleteOrgTarget] = useState<AdminOrgRow | null>(null);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [createOrgError, setCreateOrgError] = useState('');
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountEmail, setNewAccountEmail] = useState('');
  const [newAccountPhone, setNewAccountPhone] = useState('');
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [newAccountDescription, setNewAccountDescription] = useState('');
  const [newAccountStatus, setNewAccountStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newOrgId, setNewOrgId] = useState('');
  const [newEventName, setNewEventName] = useState('');
  const [newCategory, setNewCategory] = useState('Technology & Engineering');
  const [newEventDate, setNewEventDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [newStartTime, setNewStartTime] = useState('09:30');
  const [newEndTime, setNewEndTime] = useState('17:30');
  const [newEventMode, setNewEventMode] = useState<EventMode>('OFFLINE');
  const [newVenue, setNewVenue] = useState('');
  const [newCapacity, setNewCapacity] = useState(150);
  const [newDescription, setNewDescription] = useState('');
  const [newPublished, setNewPublished] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [s, o, e] = await Promise.all([
        apiRequest<AdminPlatformStats>('/admin/stats', { auth: 'admin' }),
        apiRequest<{ organizations: AdminOrgRow[] }>('/admin/organizations', { auth: 'admin' }),
        apiRequest<{ events: EventDocument[] }>('/admin/events', { auth: 'admin' }),
      ]);
      setStats(s);
      setOrgs(o.organizations);
      setEvents(e.events);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to load admin metrics.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function toggleOrgStatus(org: AdminOrgRow) {
    setBusyId(org._id);
    const nextStatus = org.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await apiRequest(`/admin/organizations/${org._id}/status`, {
        method: 'PATCH',
        auth: 'admin',
        body: { status: nextStatus },
      });
      setOrgs((prev) => prev.map((x) => (x._id === org._id ? { ...x, status: nextStatus } : x)));
      pushToast('success', `${org.organizationName} is now ${nextStatus.toLowerCase()}.`);
      loadAll();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  }

  function openCreateOrgModal() {
    setCreateOrgError('');
    setNewAccountStatus('ACTIVE');
    setCreateOrgOpen(true);
  }

  async function handleCreateOrganization(e: React.FormEvent) {
    e.preventDefault();
    setCreateOrgError('');
    setCreatingOrg(true);
    try {
      const res = await apiRequest<{ organization: AdminOrgRow }>('/admin/organizations', {
        method: 'POST',
        auth: 'admin',
        body: {
          organizationName: newAccountName.trim(),
          email: newAccountEmail.trim(),
          phone: newAccountPhone.trim(),
          password: newAccountPassword,
          description: newAccountDescription.trim(),
          status: newAccountStatus,
        },
      });
      setOrgs((prev) => [res.organization, ...prev]);
      setNewAccountName('');
      setNewAccountEmail('');
      setNewAccountPhone('');
      setNewAccountPassword('');
      setNewAccountDescription('');
      setNewAccountStatus('ACTIVE');
      setCreateOrgOpen(false);
      setTab('organizations');
      pushToast('success', `Account "${res.organization.organizationName}" created.`);
      loadAll();
    } catch (err) {
      setCreateOrgError(err instanceof ApiError ? err.message : 'Unable to create organization account.');
    } finally {
      setCreatingOrg(false);
    }
  }

  async function handleConfirmDeleteOrganization() {
    if (!deleteOrgTarget) return;
    setBusyId(deleteOrgTarget._id);
    try {
      await apiRequest(`/admin/organizations/${deleteOrgTarget._id}`, {
        method: 'DELETE',
        auth: 'admin',
      });
      setOrgs((prev) => prev.filter((x) => x._id !== deleteOrgTarget._id));
      setEvents((prev) => prev.filter((ev) => ev.organizationId !== deleteOrgTarget._id));
      pushToast('success', `Account "${deleteOrgTarget.organizationName}" permanently deleted.`);
      setDeleteOrgTarget(null);
      loadAll();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmTakedown() {
    if (!takedownTarget) return;
    setBusyId(takedownTarget._id);
    const shouldTakeDown = !takedownTarget.takenDownByAdmin;
    try {
      const res = await apiRequest<{ event: EventDocument }>(`/admin/events/${takedownTarget._id}/takedown`, {
        method: 'PATCH',
        auth: 'admin',
        body: { takenDown: shouldTakeDown, reason: takedownReason },
      });
      setEvents((prev) => prev.map((x) => (x._id === takedownTarget._id ? { ...x, ...res.event } : x)));
      pushToast('success', shouldTakeDown ? 'Event taken down from public access.' : 'Event restored.');
      setTakedownTarget(null);
      loadAll();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  }

  function openCreateModal() {
    setCreateError('');
    setNewOrgId((prev) => prev || orgs[0]?._id || '');
    setCreateOpen(true);
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreateError('');
    const hostOrgId = newOrgId || orgs[0]?._id || '';
    if (!hostOrgId) {
      setCreateError('Please select a host organization.');
      return;
    }
    setCreating(true);
    try {
      const res = await apiRequest<{ event: EventDocument }>('/admin/events', {
        method: 'POST',
        auth: 'admin',
        body: {
          organizationId: hostOrgId,
          eventName: newEventName.trim(),
          category: newCategory,
          eventDate: newEventDate,
          startTime: newStartTime,
          endTime: newEndTime,
          eventMode: newEventMode,
          venue: newVenue.trim(),
          maximumCapacity: Number(newCapacity),
          description: newDescription.trim(),
          published: newPublished,
        },
      });
      setEvents((prev) => [res.event, ...prev]);
      setNewEventName('');
      setNewVenue('');
      setNewDescription('');
      setCreateOpen(false);
      setTab('events');
      pushToast('success', `Event "${res.event.eventName}" created.`);
      loadAll();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Unable to create event.');
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmDeleteEvent() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await apiRequest(`/admin/events/${deleteTarget._id}`, {
        method: 'DELETE',
        auth: 'admin',
      });
      setEvents((prev) => prev.filter((x) => x._id !== deleteTarget._id));
      pushToast('success', `"${deleteTarget.eventName}" permanently deleted.`);
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-16 bg-slate-900 dark:bg-slate-900 border-b border-slate-800 text-white px-4 sm:px-8 flex items-center justify-between gap-6 sticky top-0 z-30">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link to="/" className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            EventHub Admin
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </Link>
          <span className="hidden sm:inline text-slate-600">/</span>
          <span className="hidden sm:inline text-xs text-slate-300 truncate">{admin?.email}</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggleButton variant="darkHeader" />
          <button
            type="button"
            onClick={() => {
              logoutAdmin();
              navigate('/admin/login');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Platform Administration
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Monitor platform-wide registrations, manage organization accounts, and moderate public events.
          </p>
        </div>

        {loading || !stats ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Organizations', value: stats.totalOrganizations },
                { label: 'Active Organizations', value: stats.activeOrganizations },
                { label: 'Total Events', value: stats.totalEvents },
                { label: 'Published Events', value: stats.publishedEvents },
                { label: 'Platform Registrations', value: stats.totalRegistrations },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {stats.registrationsByDate.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Platform Registration Volume
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.registrationsByDate}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Registrations"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setTab('organizations')}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    tab === 'organizations'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Organizations ({orgs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('events')}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    tab === 'events'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  All Events ({events.length})
                </button>
              </div>

              {tab === 'organizations' ? (
                <button
                  type="button"
                  onClick={openCreateOrgModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Event
                </button>
              )}
            </div>

            {tab === 'organizations' ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5 font-medium">Organization</th>
                        <th className="py-3.5 px-4 font-medium">Contact</th>
                        <th className="py-3.5 px-4 font-medium text-right">Events</th>
                        <th className="py-3.5 px-4 font-medium text-right">Registrations</th>
                        <th className="py-3.5 px-4 font-medium">Status</th>
                        <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {orgs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 px-5 text-center text-sm text-slate-500 dark:text-slate-400">
                            No registered organization accounts yet. Use &ldquo;Add Account&rdquo; to create one.
                          </td>
                        </tr>
                      ) : (
                        orgs.map((org) => (
                          <tr key={org._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-slate-900 dark:text-slate-100">{org.organizationName}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">Joined {org.createdAt.slice(0, 10)}</p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                              <p>{org.email}</p>
                              <p className="text-slate-400 dark:text-slate-500">{org.phone}</p>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{org.eventCount}</td>
                            <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                              {org.registrationCount}
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusText
                                tone={org.status === 'ACTIVE' ? 'success' : 'danger'}
                                label={org.status}
                              />
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyId === org._id}
                                  onClick={() => toggleOrgStatus(org)}
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors disabled:opacity-50 ${
                                    org.status === 'ACTIVE'
                                      ? 'text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-950'
                                      : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950'
                                  }`}
                                >
                                  {org.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === org._id}
                                  onClick={() => setDeleteOrgTarget(org)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950 rounded-md disabled:opacity-50"
                                  title="Delete account permanently"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5 font-medium">Event</th>
                        <th className="py-3.5 px-4 font-medium">Organization</th>
                        <th className="py-3.5 px-4 font-medium">Date</th>
                        <th className="py-3.5 px-4 font-medium text-right">Registrations</th>
                        <th className="py-3.5 px-4 font-medium">Status</th>
                        <th className="py-3.5 px-5 font-medium text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {events.map((ev) => (
                        <tr key={ev._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-5">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">{ev.eventName}</p>
                            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">/event/{ev.slug}</p>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{ev.organizationName}</td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                            {ev.eventDate}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                            {ev.totalRegistrations ?? 0} / {ev.maximumCapacity}
                          </td>
                          <td className="py-3.5 px-4">
                            {ev.takenDownByAdmin ? (
                              <StatusText tone="danger" label="Taken Down" />
                            ) : ev.published ? (
                              <StatusText tone="success" label="Published" />
                            ) : (
                              <StatusText tone="neutral" label="Draft" />
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {ev.published && !ev.takenDownByAdmin && (
                                <Link
                                  to={`/event/${ev.slug}`}
                                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                                  title="Inspect public page"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => setTakedownTarget(ev)}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md border ${
                                  ev.takenDownByAdmin
                                    ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950'
                                    : 'text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-950'
                                }`}
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                                {ev.takenDownByAdmin ? 'Restore' : 'Take Down'}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === ev._id}
                                onClick={() => setDeleteTarget(ev)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950 rounded-md disabled:opacity-50"
                                title="Delete event permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(takedownTarget)}
        title={takedownTarget?.takenDownByAdmin ? 'Restore Event?' : 'Take Down Event?'}
        description={
          takedownTarget?.takenDownByAdmin
            ? `Restore "${takedownTarget.eventName}" so the organization can publish it again.`
            : `Immediately unpublish and block "${takedownTarget?.eventName}" from public access.`
        }
        confirmLabel={takedownTarget?.takenDownByAdmin ? 'Restore Event' : 'Confirm Takedown'}
        danger={!takedownTarget?.takenDownByAdmin}
        loading={busyId === takedownTarget?._id}
        onConfirm={handleConfirmTakedown}
        onCancel={() => setTakedownTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event Permanently?"
        description={`Permanently delete "${deleteTarget?.eventName}" along with its registration form, ticket passes, and all participant registrations.`}
        confirmLabel="Delete Event"
        danger
        loading={busyId === deleteTarget?._id}
        onConfirm={handleConfirmDeleteEvent}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteOrgTarget)}
        title="Delete Organization Account?"
        description={`Permanently delete "${deleteOrgTarget?.organizationName}" (${deleteOrgTarget?.email}) along with all ${deleteOrgTarget?.eventCount ?? 0} event(s), ticket passes, and ${deleteOrgTarget?.registrationCount ?? 0} participant registration(s). This action cannot be undone.`}
        confirmLabel="Delete Account"
        danger
        loading={busyId === deleteOrgTarget?._id}
        onConfirm={handleConfirmDeleteOrganization}
        onCancel={() => setDeleteOrgTarget(null)}
      />

      {createOrgOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Create Organization Account</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Register a new organization account so it can sign in, host events, and manage participants.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOrgOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Close create account dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createOrgError && (
              <div className="mt-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg" role="alert">
                {createOrgError}
              </div>
            )}

            <form onSubmit={handleCreateOrganization} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Organization Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  placeholder="Acme Developer Network"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={newAccountEmail}
                    onChange={(e) => setNewAccountEmail(e.target.value)}
                    placeholder="events@acme.org"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={newAccountPhone}
                    onChange={(e) => setNewAccountPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Initial Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={newAccountPassword}
                    onChange={(e) => setNewAccountPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Account Status</label>
                  <select
                    value={newAccountStatus}
                    onChange={(e) => setNewAccountStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Organization Description</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={newAccountDescription}
                  onChange={(e) => setNewAccountDescription(e.target.value)}
                  placeholder="Brief overview of the organization and the events it hosts..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateOrgOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingOrg}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {creatingOrg && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Add New Event</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Create an event directly under a registered organization with default ticket passes and landing page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Close create event dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mt-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg" role="alert">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Host Organization</label>
                  <select
                    required
                    disabled={orgs.length === 0}
                    value={newOrgId || orgs[0]?._id || ''}
                    onChange={(e) => setNewOrgId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg disabled:opacity-50"
                  >
                    {orgs.length === 0 ? (
                      <option value="">No organizations available</option>
                    ) : (
                      orgs.map((o) => (
                        <option key={o._id} value={o._id}>
                          {o.organizationName}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Event Name</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={newEventName}
                    onChange={(e) => setNewEventName(e.target.value)}
                    placeholder="Cloud Builders Summit 2027"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option>Technology &amp; Engineering</option>
                    <option>Design &amp; Product</option>
                    <option>Business &amp; Startups</option>
                    <option>University &amp; Hackathon</option>
                    <option>Workshop &amp; Bootcamp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Event Mode</label>
                  <select
                    value={newEventMode}
                    onChange={(e) => setNewEventMode(e.target.value as EventMode)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option value="OFFLINE">Offline</option>
                    <option value="ONLINE">Online</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Max Capacity</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Event Date</label>
                  <input
                    type="date"
                    required
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Start Time</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">End Time</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Venue / Location</label>
                <input
                  type="text"
                  required
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="Innovation Auditorium, Bengaluru"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe the event sessions, audience, and highlights..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPublished}
                  onChange={(e) => setNewPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                />
                Publish immediately to the public directory
              </label>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
