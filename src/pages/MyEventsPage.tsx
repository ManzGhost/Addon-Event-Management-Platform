import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { EventDocument } from '../types/eventhub';
import { ConfirmDialog, EmptyState, SafeImage, StatusText } from '../components/CommonUI';

type FilterTab = 'ALL' | 'PUBLISHED' | 'DRAFT' | 'CLOSED' | 'CANCELLED';

export default function MyEventsPage() {
  const navigate = useNavigate();
  const { pushToast } = useAuth();
  const [events, setEvents] = useState<EventDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<EventDocument | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await apiRequest<{ events: EventDocument[] }>('/events', { auth: 'org' });
      setEvents(data.events);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleQuickTogglePublish(ev: EventDocument) {
    setActionBusyId(ev._id);
    try {
      const endpoint = ev.published ? `/events/${ev._id}/unpublish` : `/events/${ev._id}/publish`;
      const data = await apiRequest<{ event: EventDocument }>(endpoint, { method: 'PATCH', auth: 'org' });
      setEvents((prev) => prev.map((x) => (x._id === ev._id ? { ...x, ...data.event } : x)));
      pushToast('success', data.event.published ? 'Event published and live.' : 'Event unpublished.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionBusyId(deleteTarget._id);
    try {
      await apiRequest(`/events/${deleteTarget._id}`, { method: 'DELETE', auth: 'org' });
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      pushToast('success', `"${deleteTarget.eventName}" has been deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setActionBusyId(null);
    }
  }

  const filtered = events.filter((ev) => {
    if (filter === 'PUBLISHED' && !ev.published) return false;
    if (filter === 'DRAFT' && ev.published) return false;
    if (filter === 'CLOSED' && ev.registrationStatus !== 'CLOSED') return false;
    if (filter === 'CANCELLED' && ev.registrationStatus !== 'CANCELLED') return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.eventName.toLowerCase().includes(q) ||
      ev.slug.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">My Events</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage event landing pages, registration forms, ticket passes, and publishing status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/dashboard/events/new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Event
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(['ALL', 'PUBLISHED', 'DRAFT', 'CLOSED', 'CANCELLED'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab === 'ALL' ? 'All Events' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, slug, or venue..."
            className="pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg w-full md:w-72 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-5 h-20" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={events.length === 0 ? 'No events created yet' : 'No events match this filter'}
          description={
            events.length === 0
              ? 'Launch your first event with a custom landing page, registration form, and free ticket categories.'
              : 'Try switching tabs or clearing your search query.'
          }
          actionLabel={events.length === 0 ? 'Create First Event' : undefined}
          onAction={events.length === 0 ? () => navigate('/dashboard/events/new') : undefined}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-5 font-medium">Event</th>
                  <th className="py-3.5 px-4 font-medium">Date &amp; Mode</th>
                  <th className="py-3.5 px-4 font-medium text-right">Registrations</th>
                  <th className="py-3.5 px-4 font-medium">Visibility</th>
                  <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((ev) => (
                  <tr key={ev._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3.5 min-w-[240px]">
                        <SafeImage
                          src={ev.banner}
                          alt={ev.eventName}
                          className="w-14 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/dashboard/events/${ev._id}`}
                            className="font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 block truncate"
                          >
                            {ev.eventName}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">/event/{ev.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">{ev.eventDate}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {ev.eventMode} · {ev.category}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                      {ev.totalRegistrations ?? 0} / {ev.maximumCapacity}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      {ev.takenDownByAdmin ? (
                        <StatusText tone="danger" label="Removed by Admin" />
                      ) : ev.registrationStatus === 'CANCELLED' ? (
                        <StatusText tone="danger" label="Cancelled" />
                      ) : !ev.published ? (
                        <StatusText tone="neutral" label="Draft" />
                      ) : ev.registrationStatus === 'CLOSED' ? (
                        <StatusText tone="warning" label="Published · Closed" />
                      ) : (
                        <StatusText tone="success" label="Published · Open" />
                      )}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/dashboard/events/${ev._id}`}
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 rounded-md transition-colors"
                        >
                          Manage
                        </Link>
                        {!ev.takenDownByAdmin && (
                          <button
                            type="button"
                            disabled={actionBusyId === ev._id}
                            onClick={() => handleQuickTogglePublish(ev)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors disabled:opacity-50"
                          >
                            {ev.published ? 'Unpublish' : 'Publish'}
                          </button>
                        )}
                        {ev.published && !ev.takenDownByAdmin && (
                          <Link
                            to={`/event/${ev.slug}`}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                            title="Open public page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          title="Delete event"
                        >
                          <Trash2 className="w-4 h-4" />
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event Permanently?"
        description={`This will permanently delete "${deleteTarget?.eventName}", its landing page, ticket categories, and all associated participant registrations.`}
        confirmLabel="Delete Event"
        danger
        loading={actionBusyId === deleteTarget?._id}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
