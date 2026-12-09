import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Settings,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Organization } from '../types/eventhub';
import { SafeImage, ThemeToggleButton } from '../components/CommonUI';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/events', label: 'My Events', icon: CalendarDays, end: false },
  { to: '/dashboard/events/new', label: 'Create Event', icon: Plus, end: true },
  { to: '/dashboard/participants', label: 'Participants', icon: Users, end: true },
  { to: '/dashboard/profile', label: 'Organization Profile', icon: Building2, end: true },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings, end: true },
];

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === '/dashboard') return 'Overview';
  if (pathname === '/dashboard/events') return 'My Events';
  if (pathname === '/dashboard/events/new') return 'Create Event';
  if (pathname.startsWith('/dashboard/events/')) return 'Event Management';
  if (pathname === '/dashboard/participants') return 'Participants';
  if (pathname === '/dashboard/profile') return 'Organization Profile';
  if (pathname === '/dashboard/settings') return 'Settings';
  return 'Dashboard';
}

export default function DashboardLayout() {
  const { organization, loginOrganization, logoutOrganization, pushToast } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgEmail, setNewOrgEmail] = useState('');
  const [newOrgPhone, setNewOrgPhone] = useState('');
  const [newOrgPassword, setNewOrgPassword] = useState('');
  const [newOrgDescription, setNewOrgDescription] = useState('');
  const [switchToNewAccount, setSwitchToNewAccount] = useState(true);
  const [addAccountError, setAddAccountError] = useState('');
  const [addingAccount, setAddingAccount] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  function handleLogout() {
    logoutOrganization();
    pushToast('info', 'Signed out of your organization account.');
    navigate('/login');
  }

  function openAddAccountModal() {
    setMobileOpen(false);
    setAddAccountError('');
    setNewOrgPassword('');
    setAddAccountOpen(true);
  }

  function closeAddAccountModal() {
    if (addingAccount) return;
    setAddAccountOpen(false);
    setNewOrgPassword('');
    setAddAccountError('');
  }

  async function handleAddRegisteredAccount(e: React.FormEvent) {
    e.preventDefault();
    setAddAccountError('');
    if (newOrgName.trim().length < 2) {
      setAddAccountError('Organization name must be at least 2 characters.');
      return;
    }
    if (newOrgPassword.length < 8) {
      setAddAccountError('Password must be at least 8 characters long.');
      return;
    }
    setAddingAccount(true);
    try {
      const data = await apiRequest<{ token: string; organization: Organization }>('/auth/signup', {
        method: 'POST',
        body: {
          organizationName: newOrgName.trim(),
          email: newOrgEmail.trim(),
          phone: newOrgPhone.trim(),
          password: newOrgPassword,
          description: newOrgDescription.trim(),
        },
      });
      setNewOrgName('');
      setNewOrgEmail('');
      setNewOrgPhone('');
      setNewOrgPassword('');
      setNewOrgDescription('');
      setAddAccountOpen(false);
      if (switchToNewAccount) {
        loginOrganization(data.token, data.organization);
        pushToast('success', `Account "${data.organization.organizationName}" created and signed in.`);
        navigate('/dashboard');
      } else {
        pushToast('success', `Registered account "${data.organization.organizationName}" created.`);
      }
    } catch (err) {
      setAddAccountError(err instanceof ApiError ? err.message : 'Unable to register account.');
    } finally {
      setAddingAccount(false);
    }
  }

  function openDeleteAccountModal() {
    setMobileOpen(false);
    setDeletePassword('');
    setDeleteError('');
    setDeleteOpen(true);
  }

  function closeDeleteAccountModal() {
    if (deletingAccount) return;
    setDeleteOpen(false);
    setDeletePassword('');
    setDeleteError('');
  }

  async function handleConfirmDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm account deletion.');
      return;
    }
    setDeletingAccount(true);
    try {
      const res = await apiRequest<{ deleted: boolean; message?: string }>('/organizations/account', {
        method: 'DELETE',
        auth: 'org',
        body: { password: deletePassword },
      });
      setDeletePassword('');
      setDeleteOpen(false);
      logoutOrganization();
      pushToast(
        'success',
        res.message || 'Your organization account and all associated data have been permanently deleted.'
      );
      navigate('/login', { replace: true, state: { accountDeleted: true } });
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Unable to delete account. Please try again.');
    } finally {
      setDeletingAccount(false);
    }
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          EventHub
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3">
          <SafeImage
            src={organization?.logo}
            alt={organization?.organizationName || 'Organization logo'}
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {organization?.organizationName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{organization?.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={openAddAccountModal}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-900/70 rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Account</span>
          </button>
          <button
            type="button"
            onClick={openDeleteAccountModal}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/70 rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Organization workspace">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 min-w-0">
              <span className="hidden sm:inline truncate">{organization?.organizationName}</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {getBreadcrumbLabel(location.pathname)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Public Directory
            </Link>
            <ThemeToggleButton />
            <Link
              to="/dashboard/events/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create Event
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {addAccountOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sidebar-add-account-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <h3
                    id="sidebar-add-account-title"
                    className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    Add Registered Account
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Create a new organization account on EventHub.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAddAccountModal}
                disabled={addingAccount}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-50"
                aria-label="Close add account dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addAccountError && (
              <div
                className="mt-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg"
                role="alert"
              >
                {addAccountError}
              </div>
            )}

            <form onSubmit={handleAddRegisteredAccount} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="Acme Developer Collective"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={newOrgEmail}
                    onChange={(e) => setNewOrgEmail(e.target.value)}
                    placeholder="events@organization.org"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={newOrgPhone}
                    onChange={(e) => setNewOrgPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newOrgPassword}
                  onChange={(e) => setNewOrgPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Organization Description (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={newOrgDescription}
                  onChange={(e) => setNewOrgDescription(e.target.value)}
                  placeholder="Brief summary of the organization and events hosted..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={switchToNewAccount}
                  onChange={(e) => setSwitchToNewAccount(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                />
                Sign in to this new account immediately after creating
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeAddAccountModal}
                  disabled={addingAccount}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingAccount}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 transition-colors"
                >
                  {addingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
                  {addingAccount ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sidebar-delete-account-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                <h3
                  id="sidebar-delete-account-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Delete Registered Account
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDeleteAccountModal}
                disabled={deletingAccount}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-50"
                aria-label="Close delete account dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                Permanently delete <span className="font-semibold text-slate-900 dark:text-slate-100">{organization?.organizationName}</span> ({organization?.email})?
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3 leading-relaxed">
                This permanently removes your account along with all events, landing pages, registration forms, ticket categories, and participant registrations. Active sessions will be signed out immediately.
              </p>
            </div>

            {deleteError && (
              <div
                className="mt-4 p-3 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg"
                role="alert"
              >
                {deleteError}
              </div>
            )}

            <form onSubmit={handleConfirmDeleteAccount} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="sidebar-delete-account-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Enter your password to confirm
                </label>
                <input
                  id="sidebar-delete-account-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDeleteAccountModal}
                  disabled={deletingAccount}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deletingAccount || !deletePassword}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 transition-colors"
                >
                  {deletingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
                  {deletingAccount ? 'Deleting...' : 'Delete Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
