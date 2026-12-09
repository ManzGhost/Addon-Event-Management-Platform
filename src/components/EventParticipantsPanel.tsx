import React, { useEffect, useState } from 'react';
import { Download, Eye, Loader2, Search, X } from 'lucide-react';
import { apiRequest, downloadAuthenticatedCsv } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { RegistrationDocument, TicketCategoryDocument } from '../types/eventhub';
import { EmptyState, StatusText } from './CommonUI';

export default function EventParticipantsPanel({
  eventId,
  eventSlug,
}: {
  eventId: string;
  eventSlug: string;
}) {
  const { pushToast } = useAuth();
  const [tickets, setTickets] = useState<TicketCategoryDocument[]>([]);
  const [participants, setParticipants] = useState<RegistrationDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState<RegistrationDocument | null>(null);

  useEffect(() => {
    apiRequest<{ tickets: TicketCategoryDocument[] }>(`/events/${eventId}/tickets`, { auth: 'org' })
      .then((d) => setTickets(d.tickets))
      .catch(() => {});
  }, [eventId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (search.trim()) params.set('search', search.trim());
    if (ticketCategoryId) params.set('ticketCategoryId', ticketCategoryId);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);

    apiRequest<{ participants: RegistrationDocument[]; total: number; totalPages: number }>(
      `/events/${eventId}/participants?${params.toString()}`,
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
  }, [eventId, page, search, ticketCategoryId, dateFrom, dateTo]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      await downloadAuthenticatedCsv(
        `/events/${eventId}/participants/export`,
        `${eventSlug || 'event'}-participants.csv`
      );
      pushToast('success', 'Participant CSV exported.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  }

  const inputCls =
    'px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Registered Participants</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {total} confirmed {total === 1 ? 'attendee' : 'attendees'} matching filters
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Export CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Name, email, phone, or ID..."
              className={`w-full pl-9 pr-3 ${inputCls}`}
            />
          </div>

          <select
            value={ticketCategoryId}
            onChange={(e) => {
              setPage(1);
              setTicketCategoryId(e.target.value);
            }}
            className={inputCls}
          >
            <option value="">All Ticket Categories</option>
            {tickets.map((t) => (
              <option key={t._id} value={t._id}>
                {t.categoryName}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            aria-label="Filter from date"
            className={inputCls}
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            aria-label="Filter to date"
            className={inputCls}
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl h-48 animate-pulse" />
      ) : participants.length === 0 ? (
        <EmptyState
          title="No participant records yet"
          description="Share your published public event link so visitors can select a pass and submit the registration form."
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-5 font-medium">Registration ID</th>
                  <th className="py-3 px-4 font-medium">Attendee</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Ticket Pass</th>
                  <th className="py-3 px-4 font-medium">Registered On</th>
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
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.participantEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {p.participantPhone || '—'}
                    </td>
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
                        View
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

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">{selected.registrationId}</p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selected.participantName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selected.ticketCategoryName} · Registered {selected.registrationDate.slice(0, 10)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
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
                        <a href={value} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 underline">
                          Open uploaded file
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
