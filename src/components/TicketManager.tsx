import React, { useEffect, useState } from 'react';
import { Edit2, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { EventDocument, TicketCategoryDocument } from '../types/eventhub';
import { ConfirmDialog } from './CommonUI';

export default function TicketManager({
  event,
  onEventUpdated,
}: {
  event: EventDocument;
  onEventUpdated: (ev: EventDocument) => void;
}) {
  const { pushToast } = useAuth();
  const [tickets, setTickets] = useState<TicketCategoryDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const [maximumCapacity, setMaximumCapacity] = useState(event.maximumCapacity);
  const [registrationStartDate, setRegistrationStartDate] = useState(event.registrationStartDate?.slice(0, 10) || '');
  const [registrationEndDate, setRegistrationEndDate] = useState(event.registrationEndDate?.slice(0, 10) || '');
  const [savingWindow, setSavingWindow] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newQty, setNewQty] = useState(50);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editQty, setEditQty] = useState(50);

  const [deleteTarget, setDeleteTarget] = useState<TicketCategoryDocument | null>(null);

  async function loadTickets() {
    setLoading(true);
    try {
      const data = await apiRequest<{ tickets: TicketCategoryDocument[] }>(`/events/${event._id}/tickets`, {
        auth: 'org',
      });
      setTickets(data.tickets);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to load ticket categories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
    setMaximumCapacity(event.maximumCapacity);
    setRegistrationStartDate(event.registrationStartDate?.slice(0, 10) || '');
    setRegistrationEndDate(event.registrationEndDate?.slice(0, 10) || '');
  }, [event._id]);

  async function handleSaveCapacityWindow(e: React.FormEvent) {
    e.preventDefault();
    setSavingWindow(true);
    try {
      const data = await apiRequest<{ event: EventDocument }>(`/events/${event._id}`, {
        method: 'PUT',
        auth: 'org',
        body: {
          maximumCapacity: Number(maximumCapacity),
          registrationStartDate,
          registrationEndDate,
        },
      });
      onEventUpdated(data.event);
      pushToast('success', 'Event capacity and registration schedule saved.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to save schedule.');
    } finally {
      setSavingWindow(false);
    }
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || newQty < 1) return;
    setCreating(true);
    try {
      const data = await apiRequest<{ ticket: TicketCategoryDocument }>(`/events/${event._id}/tickets`, {
        method: 'POST',
        auth: 'org',
        body: { categoryName: newName.trim(), description: newDesc.trim(), totalQuantity: Number(newQty) },
      });
      setTickets((prev) => [...prev, data.ticket]);
      setNewName('');
      setNewDesc('');
      setNewQty(50);
      pushToast('success', `Ticket category "${data.ticket.categoryName}" added.`);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to create ticket category.');
    } finally {
      setCreating(false);
    }
  }

  function startEdit(t: TicketCategoryDocument) {
    setEditingId(t._id);
    setEditName(t.categoryName);
    setEditDesc(t.description);
    setEditQty(t.totalQuantity);
  }

  async function handleSaveEdit(ticketId: string) {
    try {
      const data = await apiRequest<{ ticket: TicketCategoryDocument }>(`/tickets/${ticketId}`, {
        method: 'PUT',
        auth: 'org',
        body: { categoryName: editName.trim(), description: editDesc.trim(), totalQuantity: Number(editQty) },
      });
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? data.ticket : t)));
      setEditingId(null);
      pushToast('success', 'Ticket category updated.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to update ticket.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/tickets/${deleteTarget._id}`, { method: 'DELETE', auth: 'org' });
      setTickets((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      pushToast('success', `"${deleteTarget.categoryName}" removed.`);
      setDeleteTarget(null);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to remove ticket category.');
    }
  }

  const totalAllocated = tickets.reduce((s, t) => s + t.totalQuantity, 0);
  const totalRegistered = tickets.reduce((s, t) => s + t.registeredQuantity, 0);

  const inputCls =
    'px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

  return (
    <div className="space-y-6">
      {/* Global Capacity & Registration Dates */}
      <form onSubmit={handleSaveCapacityWindow} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Capacity &amp; Registration Window</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Registrations automatically pause when maximum capacity is reached or after the closing date.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            Allocated across passes: {totalAllocated} · Registered: {totalRegistered}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Maximum Event Capacity</label>
            <input
              type="number"
              min={1}
              value={maximumCapacity}
              onChange={(e) => setMaximumCapacity(Number(e.target.value))}
              className={`w-full font-mono ${inputCls}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Registration Start Date</label>
            <input
              type="date"
              value={registrationStartDate}
              onChange={(e) => setRegistrationStartDate(e.target.value)}
              className={`w-full ${inputCls}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Registration End Date</label>
            <input
              type="date"
              value={registrationEndDate}
              onChange={(e) => setRegistrationEndDate(e.target.value)}
              className={`w-full ${inputCls}`}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingWindow}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
        >
          {savingWindow ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Capacity &amp; Dates
        </button>
      </form>

      {/* Ticket Category List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Free Ticket Categories</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All registrations are free. Atomic seat locking guarantees zero overbooking under concurrent traffic.
          </p>
        </div>

        {loading ? (
          <div className="p-6 h-32 animate-pulse" />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tickets.map((t) => {
              const remaining = Math.max(0, t.totalQuantity - t.registeredQuantity);
              const pct = t.totalQuantity > 0 ? Math.min(100, Math.round((t.registeredQuantity / t.totalQuantity) * 100)) : 0;
              const isEditing = editingId === t._id;

              return (
                <div key={t._id} className="p-5">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={`sm:col-span-3 ${inputCls}`}
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className={`sm:col-span-5 ${inputCls}`}
                      />
                      <input
                        type="number"
                        min={t.registeredQuantity || 1}
                        value={editQty}
                        onChange={(e) => setEditQty(Number(e.target.value))}
                        className={`sm:col-span-2 font-mono ${inputCls}`}
                      />
                      <div className="sm:col-span-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(t._id)}
                          className="px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-3">
                          <h4 className="font-semibold text-slate-900 dark:text-slate-100">{t.categoryName}</h4>
                          <span className="text-xs text-slate-500 dark:text-slate-400">Free Pass</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description || 'No description'}</p>
                        <div className="mt-2.5 max-w-sm">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums mb-1">
                            <span>{t.registeredQuantity} registered</span>
                            <span>{remaining} remaining / {t.totalQuantity} total</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={t.registeredQuantity > 0}
                          onClick={() => setDeleteTarget(t)}
                          title={t.registeredQuantity > 0 ? 'Cannot delete pass with existing registrations' : 'Delete pass'}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add New Ticket Category */}
      <form onSubmit={handleCreateTicket} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Add Ticket Category</h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Workshop Pass"
            className={`sm:col-span-3 ${inputCls}`}
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="What is included with this pass?"
            className={`sm:col-span-5 ${inputCls}`}
          />
          <input
            type="number"
            min={1}
            required
            value={newQty}
            onChange={(e) => setNewQty(Number(e.target.value))}
            placeholder="Quantity"
            className={`sm:col-span-2 font-mono ${inputCls}`}
          />
          <button
            type="submit"
            disabled={creating}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Pass
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Ticket Category?"
        description={`Remove "${deleteTarget?.categoryName}" from this event?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
