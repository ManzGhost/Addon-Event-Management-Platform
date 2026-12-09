import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Copy, ExternalLink, Loader2, Save, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { EventDocument, EventMode, EventStats } from '../types/eventhub';
import { ConfirmDialog, ImageUploadField, StatusText } from '../components/CommonUI';
import LandingPageBuilder from '../components/LandingPageBuilder';
import FormBuilder from '../components/FormBuilder';
import TicketManager from '../components/TicketManager';
import EventParticipantsPanel from '../components/EventParticipantsPanel';

type ManageTab = 'overview' | 'landing' | 'form' | 'tickets' | 'participants' | 'details';

export default function EventManagementPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pushToast } = useAuth();
  const { isDark } = useTheme();

  const [event, setEvent] = useState<EventDocument | null>(null);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ManageTab>('overview');
  const [busyAction, setBusyAction] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  async function loadEventAndStats() {
    if (!id) return;
    setLoading(true);
    try {
      const [evRes, statsRes] = await Promise.all([
        apiRequest<{ event: EventDocument }>(`/events/${id}`, { auth: 'org' }),
        apiRequest<EventStats>(`/events/${id}/stats`, { auth: 'org' }),
      ]);
      setEvent(evRes.event);
      setStats(statsRes);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to load event.');
      navigate('/dashboard/events');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEventAndStats();
  }, [id]);

  async function handleLifecycle(action: 'publish' | 'unpublish' | 'close' | 'reopen' | 'cancel') {
    if (!event) return;
    setBusyAction(true);
    try {
      const data = await apiRequest<{ event: EventDocument }>(`/events/${event._id}/${action}`, {
        method: 'PATCH',
        auth: 'org',
      });
      setEvent((prev) => (prev ? { ...prev, ...data.event } : data.event));
      const msgMap = {
        publish: 'Event is now published and accessible publicly.',
        unpublish: 'Event moved back to draft.',
        close: 'Registrations are now closed.',
        reopen: 'Registrations are open again.',
        cancel: 'Event marked as cancelled.',
      };
      pushToast('success', msgMap[action]);
      setConfirmCancelOpen(false);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Action failed.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDeleteEvent() {
    if (!event) return;
    setBusyAction(true);
    try {
      await apiRequest(`/events/${event._id}`, { method: 'DELETE', auth: 'org' });
      pushToast('success', 'Event permanently deleted.');
      navigate('/dashboard/events');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(false);
    }
  }

  function handleCopyPublicUrl() {
    if (!event) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard?.writeText(url).then(() => {
      pushToast('success', 'Public event URL copied to clipboard.');
    });
  }

  if (loading || !event) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
        <div className="h-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
      </div>
    );
  }

  const chartGridStroke = isDark ? '#334155' : '#e2e8f0';
  const chartAxisTick = { fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' };
  const tooltipStyle = isDark
    ? {
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        color: '#f8fafc',
        borderRadius: '0.5rem',
        fontSize: '12px',
      }
    : {
        backgroundColor: '#ffffff',
        borderColor: '#e2e8f0',
        color: '#0f172a',
        borderRadius: '0.5rem',
        fontSize: '12px',
      };

  return (
    <div className="space-y-6">
      {/* Header Banner Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              to="/dashboard/events"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to My Events
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {event.eventName}
              </h1>
              {event.takenDownByAdmin ? (
                <StatusText tone="danger" label="Taken Down by Admin" />
              ) : event.registrationStatus === 'CANCELLED' ? (
                <StatusText tone="danger" label="Cancelled" />
              ) : !event.published ? (
                <StatusText tone="neutral" label="Draft" />
              ) : event.registrationStatus === 'CLOSED' ? (
                <StatusText tone="warning" label="Published · Closed" />
              ) : (
                <StatusText tone="success" label="Published · Open" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono text-slate-700 dark:text-slate-300">/event/{event.slug}</span>
              <span>·</span>
              <span className="tabular-nums">{event.eventDate}</span>
              <span>·</span>
              <span>{event.venue}</span>
              <button
                type="button"
                onClick={handleCopyPublicUrl}
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
              {event.published && !event.takenDownByAdmin && (
                <Link
                  to={`/event/${event.slug}`}
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium"
                >
                  Open Public Page
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Lifecycle Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!event.takenDownByAdmin && (
              <>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleLifecycle(event.published ? 'unpublish' : 'publish')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    event.published
                      ? 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      : 'text-white bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {event.published ? 'Unpublish' : 'Publish Event'}
                </button>

                {event.registrationStatus === 'OPEN' ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleLifecycle('close')}
                    className="px-3.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-lg whitespace-nowrap"
                  >
                    Close Registrations
                  </button>
                ) : event.registrationStatus === 'CLOSED' ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleLifecycle('reopen')}
                    className="px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg whitespace-nowrap"
                  >
                    Reopen Registrations
                  </button>
                ) : null}

                {event.registrationStatus !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmCancelOpen(true)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
                  >
                    Cancel Event
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              disabled={busyAction}
              onClick={() => setConfirmDeleteOpen(true)}
              className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700 rounded-lg"
              title="Delete event"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {[
            { id: 'overview', label: 'Analytics & Overview' },
            { id: 'landing', label: 'Landing Page Builder' },
            { id: 'form', label: 'Registration Form' },
            { id: 'tickets', label: 'Tickets & Capacity' },
            { id: 'participants', label: 'Participants' },
            { id: 'details', label: 'Event Details' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as ManageTab);
                if (item.id === 'overview') loadEventAndStats();
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Registrations</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.totalRegistrations}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Remaining Seats</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                {stats.remainingSeats}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Maximum Capacity</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.maximumCapacity}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Registrations by Ticket Category
              </h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.registrationsByTicket}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
                    <XAxis dataKey="categoryName" tick={chartAxisTick} />
                    <YAxis allowDecimals={false} tick={chartAxisTick} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="registeredQuantity" name="Registered" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="remainingQuantity" name="Remaining" fill={isDark ? '#475569' : '#cbd5e1'} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Registrations Over Time
              </h3>
              {stats.registrationsOverTime.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Daily registration chart will populate as attendees register.
                </div>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.registrationsOverTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
                      <XAxis dataKey="date" tick={chartAxisTick} />
                      <YAxis allowDecimals={false} tick={chartAxisTick} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Registrations"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={isDark ? 0.24 : 0.14}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'landing' && (
        <LandingPageBuilder
          event={event}
          onSaved={(patch) => setEvent((prev) => (prev ? { ...prev, ...patch } : prev))}
        />
      )}

      {tab === 'form' && <FormBuilder eventId={event._id} />}

      {tab === 'tickets' && (
        <TicketManager
          event={event}
          onEventUpdated={(updated) => setEvent((prev) => (prev ? { ...prev, ...updated } : updated))}
        />
      )}

      {tab === 'participants' && (
        <EventParticipantsPanel eventId={event._id} eventSlug={event.slug} />
      )}

      {tab === 'details' && (
        <EventDetailsEditor
          event={event}
          onUpdated={(updated) => setEvent((prev) => (prev ? { ...prev, ...updated } : updated))}
        />
      )}

      <ConfirmDialog
        open={confirmCancelOpen}
        title="Cancel This Event?"
        description="Cancelling stops all new registrations and displays a cancelled notice on the public event page."
        confirmLabel="Cancel Event"
        danger
        loading={busyAction}
        onConfirm={() => handleLifecycle('cancel')}
        onCancel={() => setConfirmCancelOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Event Permanently?"
        description="This permanently removes the event, its landing page, registration form, tickets, and all participant submissions."
        confirmLabel="Delete Permanently"
        danger
        loading={busyAction}
        onConfirm={handleDeleteEvent}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}

function EventDetailsEditor({
  event,
  onUpdated,
}: {
  event: EventDocument;
  onUpdated: (updated: EventDocument) => void;
}) {
  const { pushToast } = useAuth();
  const [eventName, setEventName] = useState(event.eventName);
  const [slug, setSlug] = useState(event.slug);
  const [category, setCategory] = useState(event.category);
  const [description, setDescription] = useState(event.description);
  const [eventDate, setEventDate] = useState(event.eventDate);
  const [startTime, setStartTime] = useState(event.startTime);
  const [endTime, setEndTime] = useState(event.endTime);
  const [venue, setVenue] = useState(event.venue);
  const [eventMode, setEventMode] = useState<EventMode>(event.eventMode);
  const [organizerDetails, setOrganizerDetails] = useState(event.organizerDetails);
  const [email, setEmail] = useState(event.contactInformation?.email || '');
  const [phone, setPhone] = useState(event.contactInformation?.phone || '');
  const [website, setWebsite] = useState(event.contactInformation?.website || '');
  const [banner, setBanner] = useState(event.banner);
  const [logo, setLogo] = useState(event.logo);
  const [promoVideoUrl, setPromoVideoUrl] = useState(event.promoVideoUrl || '');
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await apiRequest<{ event: EventDocument }>(`/events/${event._id}`, {
        method: 'PUT',
        auth: 'org',
        body: {
          eventName,
          slug,
          category,
          description,
          eventDate,
          startTime,
          endTime,
          venue,
          eventMode,
          organizerDetails,
          contactInformation: { email, phone, website },
          banner,
          logo,
          promoVideoUrl,
        },
      });
      onUpdated(data.event);
      pushToast('success', 'Event details saved.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to save details.');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 max-w-4xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Event Name</label>
          <input
            type="text"
            required
            value={eventName}
            onChange={(e) => setEventName(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Public URL Slug</label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className={`${inputCls} font-mono`}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Description</label>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className={labelCls}>Category</label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Event Date</label>
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Start Time</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>End Time</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Venue / Location</label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Event Mode</label>
          <select
            value={eventMode}
            onChange={(e) => setEventMode(e.target.value as EventMode)}
            className={inputCls}
          >
            <option value="OFFLINE">Offline</option>
            <option value="ONLINE">Online</option>
            <option value="HYBRID">Hybrid</option>
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>Organizer Details</label>
        <input
          type="text"
          value={organizerDetails}
          onChange={(e) => setOrganizerDetails(e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Contact Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Contact Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Promotional Video URL</label>
          <input
            type="url"
            value={promoVideoUrl}
            onChange={(e) => setPromoVideoUrl(e.target.value)}
            placeholder="https://..."
            className={inputCls}
          />
        </div>
      </div>

      <div className="space-y-5 pt-2">
        <ImageUploadField label="Event Banner" value={banner} onChange={setBanner} aspect="wide" />
        <ImageUploadField label="Event Logo" value={logo} onChange={setLogo} aspect="square" />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save Event Details
      </button>
    </form>
  );
}
