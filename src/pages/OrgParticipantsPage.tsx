import React, { useEffect, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { EventDocument, RegistrationDocument } from '../types/eventhub';
import { EmptyState, StatusText } from '../components/CommonUI';

export default function OrgParticipantsPage() {
  const [events, setEvents] = useState<EventDocument[]>([]);
  const [participants, setParticipants] = useState<RegistrationDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [eventId, setEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<RegistrationDocument | null>(null);

  useEffect(() => {
    apiRequest<{ events: EventDocument[] }>('/events', { auth: 'org' })
      .then((d) => setEvents(d.events))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (search.trim()) params.set('search', search.trim());
    if (eventId) params.set('eventId', eventId);

    apiRequest<{ participants: RegistrationDocument[]; total: number; totalPages: number }>(
      `/participants?${params.toString()}`,
      { auth: 'org' }
    )
      .then((data) => {
        if (!active) return;
        setParticipants(data.participants);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(() => {
        if (active) setParticipants([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, eventId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">All Participants</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search and inspect participant registrations across all of your organization&apos;s events.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name, email, phone, or registration ID..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <select
          value={eventId}
          onChange={(e) => {
            setPage(1);
            setEventId(e.target.value);
          }}
          className="px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
        >
          <option value="">All Events</option>
          {events.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {ev.eventName}
            </option>
          ))}
        </select>

        <span className="text-xs text-slate-500 dark:text-slate-400 sm:ml-auto tabular-nums">
          {total} total {total === 1 ? 'record' : 'records'}
        </span>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl h-56 animate-pulse" />
      ) : participants.length === 0 ? (
        <EmptyState
          title="No participants found"
          description="Once visitors register on your published event pages, their submissions will appear here."
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-5 font-medium">Registration ID</th>
                  <th className="py-3 px-4 font-medium">Participant</th>
                  <th className="py-3 px-4 font-medium">Event</th>
                  <th className="py-3 px-4 font-medium">Ticket Pass</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {participants.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {p.registrationId}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{p.participantName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.participantEmail} · {p.participantPhone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{p.eventName}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{p.ticketCategoryName}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {p.registrationDate.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText tone={p.status === 'CONFIRMED' ? 'success' : 'danger'} label={p.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="tabular-nums">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Participant Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{selected.registrationId}</p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selected.participantName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selected.eventName} · {selected.ticketCategoryName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Close participant details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {Object.entries(selected.participantDetails || {}).map(([key, value]) => (
                <div key={key} className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400 capitalize">{key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right break-all">
                    {Array.isArray(value)
                      ? value.join(', ')
                      : typeof value === 'string' && value.startsWith('/uploads/')
                      ? (
                        <a
                          href={value}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 dark:text-indigo-400 underline"
                        >
                          View uploaded file
                        </a>
                      )
                      : String(value || '—')}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
