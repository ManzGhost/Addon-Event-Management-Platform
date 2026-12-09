import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Download, Home, Loader2, Mail, Printer, Ticket, Upload } from 'lucide-react';
import { ApiError, apiRequest, uploadImageFile } from '../services/api';
import type {
  EventDocument,
  FormField,
  RegistrationDocument,
  RegistrationFormDocument,
  TicketCategoryDocument,
} from '../types/eventhub';
import PublicLandingRenderer from '../components/PublicLandingRenderer';
import { SafeImage, ThemeToggleButton } from '../components/CommonUI';

interface AvailabilityData {
  canRegister: boolean;
  reason?: string;
  totalRegistered: number;
  maximumCapacity: number;
  remainingSeats: number;
  tickets: Array<TicketCategoryDocument & { remainingQuantity: number }>;
}

interface PublicEventResponse {
  event: EventDocument;
  organization: {
    organizationName: string;
    logo: string;
    description: string;
  };
  registrationForm: RegistrationFormDocument;
  availability: AvailabilityData;
}

interface ConfirmationPayload {
  registration: RegistrationDocument;
  event: {
    eventName: string;
    slug: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    venue: string;
    eventMode: string;
    logo: string;
    contactInformation: { email: string; phone: string };
  };
  availability: AvailabilityData;
}

export default function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const registerRef = useRef<HTMLElement | null>(null);

  const [data, setData] = useState<PublicEventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundMsg, setNotFoundMsg] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationPayload | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFoundMsg('');
    setConfirmation(null);

    apiRequest<PublicEventResponse>(`/public/events/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        const firstAvailable = res.availability.tickets.find((t) => t.remainingQuantity > 0);
        setSelectedTicketId(firstAvailable?._id || res.availability.tickets[0]?._id || '');
        const initial: Record<string, any> = {};
        for (const f of res.registrationForm.fields || []) {
          initial[f.key] = f.type === 'checkbox' ? [] : '';
        }
        setFormValues(initial);
      })
      .catch((err) => {
        if (active) setNotFoundMsg(err instanceof ApiError ? err.message : 'Event page not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  function scrollToRegister() {
    registerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function validateClientSide(fields: FormField[]): Record<string, string> {
    const errors: Record<string, string> = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const phoneRe = /^[+]?[0-9\s\-().]{7,20}$/;

    for (const f of fields) {
      const val = formValues[f.key];
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0);

      if (f.required && empty) {
        errors[f.key] = `${f.label} is required.`;
        continue;
      }
      if (empty) continue;

      if (f.type === 'email' && !emailRe.test(String(val).trim())) {
        errors[f.key] = 'Enter a valid email address.';
      }
      if (f.type === 'phone' && !phoneRe.test(String(val).trim())) {
        errors[f.key] = 'Enter a valid phone number.';
      }
      if ((f.type === 'short_text' || f.type === 'long_text') && typeof val === 'string') {
        if (f.minLength && val.trim().length < f.minLength) {
          errors[f.key] = `Must be at least ${f.minLength} characters.`;
        }
        if (f.maxLength && val.trim().length > f.maxLength) {
          errors[f.key] = `Must be at most ${f.maxLength} characters.`;
        }
      }
      if (f.type === 'number') {
        const num = Number(val);
        if (typeof f.min === 'number' && num < f.min) errors[f.key] = `Minimum value is ${f.min}.`;
        if (typeof f.max === 'number' && num > f.max) errors[f.key] = `Maximum value is ${f.max}.`;
      }
    }
    return errors;
  }

  async function handleFileUpload(fieldKey: string, file: File | undefined) {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const url = await uploadImageFile(file, true);
      setFormValues((prev) => ({ ...prev, [fieldKey]: url }));
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldKey];
        return copy;
      });
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldKey]: err instanceof Error ? err.message : 'File upload failed.',
      }));
    } finally {
      setUploadingField(null);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !slug) return;
    setSubmitError('');

    if (!selectedTicketId) {
      setSubmitError('Please choose a ticket category.');
      return;
    }

    const clientErrors = validateClientSide(data.registrationForm.fields || []);
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      setSubmitError('Please fix the highlighted fields below.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<ConfirmationPayload>(
        `/public/events/${encodeURIComponent(slug)}/register`,
        {
          method: 'POST',
          body: {
            ticketCategoryId: selectedTicketId,
            participantDetails: formValues,
          },
        }
      );
      setConfirmation(res);
      setData((prev) => (prev ? { ...prev, availability: res.availability } : prev));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError('Registration could not be completed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadPassHtml() {
    if (!confirmation) return;
    const { registration, event } = confirmation;
    const ticketText = [
      `EVENTHUB OFFICIAL REGISTRATION PASS`,
      `====================================`,
      `Event: ${event.eventName}`,
      `Date: ${event.eventDate} (${event.startTime} - ${event.endTime})`,
      `Venue: ${event.venue} (${event.eventMode})`,
      `Registration ID: ${registration.registrationId}`,
      `Ticket Pass: ${registration.ticketCategoryName}`,
      `Attendee: ${registration.participantName}`,
      `Email: ${registration.participantEmail}`,
      `Status: ${registration.status}`,
      `Registered At: ${registration.registrationDate}`,
    ].join('\n');

    const blob = new Blob([ticketText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${registration.registrationId}-ticket.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
          Loading event website...
        </div>
      </div>
    );
  }

  if (notFoundMsg || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Event Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{notFoundMsg || 'This event page could not be found.'}</p>
          <Link
            to="/"
            className="mt-6 inline-block px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            Browse Published Events
          </Link>
        </div>
      </div>
    );
  }

  // ---- Screen 10: Registration Confirmation Page ----
  if (confirmation) {
    const { registration, event } = confirmation;
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4 sm:px-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between no-print">
            <Link to={`/event/${event.slug}`} onClick={() => setConfirmation(null)} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
              Back to {event.eventName}
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggleButton />
              <Link to="/" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700">
                EventHub Directory
              </Link>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-indigo-600 text-white px-6 sm:px-8 py-7">
              <div className="flex items-center gap-2.5 text-indigo-100 text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 text-white" />
                Registration Confirmed
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">{event.eventName}</h1>
              <p className="mt-1 text-sm text-indigo-100 tabular-nums">
                {event.eventDate} · {event.startTime} – {event.endTime} · {event.venue}
              </p>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-8 items-center">
              <div className="sm:col-span-7 space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Unique Registration ID</p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tracking-wide">
                    {registration.registrationId}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Attendee</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{registration.participantName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Ticket Pass</dt>
                    <dd className="font-semibold text-indigo-700 dark:text-indigo-400 mt-0.5">{registration.ticketCategoryName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Email</dt>
                    <dd className="text-slate-800 dark:text-slate-200 mt-0.5 break-all">{registration.participantEmail}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Status</dt>
                    <dd className="font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">{registration.status}</dd>
                  </div>
                </dl>

                {registration.emailDelivery && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <Mail className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      {registration.emailDelivery.mode === 'smtp'
                        ? `Confirmation email sent to ${registration.emailDelivery.recipient}.`
                        : `Confirmation receipt generated for ${registration.emailDelivery.recipient}.`}
                    </span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
                {registration.qrCodeDataUrl && (
                  <img
                    src={registration.qrCodeDataUrl}
                    alt={`QR Pass ${registration.registrationId}`}
                    className="w-44 h-44 rounded-lg bg-white p-2 border border-slate-200"
                  />
                )}
                <p className="mt-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Present QR code at venue check-in
                </p>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF Ticket
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPassHtml}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg"
                >
                  <Download className="w-4 h-4" />
                  Download Pass
                </button>
              </div>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
              >
                Return to Event Page
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Screen 8 & 9: Public Event Landing Page + Visitor Registration ----
  const { event, organization, registrationForm, availability } = data;
  const visibleSections = [...(event.landingPageSections || [])]
    .filter((s) => s.visible !== false)
    .sort((a, b) => a.order - b.order);
  const navSections = visibleSections.slice(0, 4);
  const primaryColor = event.themeConfiguration?.primaryColor || '#4f46e5';

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950">
      {/* Public Event Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link to={`/event/${event.slug}`} className="font-display font-bold text-base text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
              {event.eventName}
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navSections.map((sec) => (
              <a
                key={sec.id}
                href={`#section-${sec.id}`}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {sec.title}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={scrollToRegister}
              style={{ backgroundColor: primaryColor }}
              className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              {availability.canRegister ? event.themeConfiguration?.ctaLabel || 'Register' : 'Registration Status'}
            </button>
          </div>
        </div>
      </header>

      {/* Dynamic Event Landing Page */}
      <PublicLandingRenderer
        event={event}
        organizationName={organization.organizationName}
        sections={event.landingPageSections || []}
        theme={event.themeConfiguration}
        banner={event.banner}
        logo={event.logo}
        galleryImages={event.galleryImages}
        remainingSeats={availability.remainingSeats}
        maximumCapacity={availability.maximumCapacity}
        canRegister={availability.canRegister}
        onCtaClick={scrollToRegister}
      />

      {/* Visitor Registration Section */}
      <section ref={registerRef} id="register" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">Complimentary Registration</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
                Reserve Your Seat
              </h2>
            </div>
            <p className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {availability.remainingSeats} of {availability.maximumCapacity} seats remaining
            </p>
          </div>

          {!availability.canRegister ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Registration Unavailable</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {availability.reason || 'Registrations are currently closed for this event.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-8">
              {/* Step A: Select Ticket Category */}
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  1. Select Ticket Category
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {availability.tickets.map((t) => {
                    const soldOut = t.remainingQuantity <= 0;
                    const active = selectedTicketId === t._id;
                    return (
                      <button
                        key={t._id}
                        type="button"
                        disabled={soldOut}
                        onClick={() => setSelectedTicketId(t._id)}
                        className={`p-4 rounded-xl border text-left transition-colors ${
                          soldOut
                            ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 opacity-50 cursor-not-allowed'
                            : active
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{t.categoryName}</span>
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Free</span>
                        </div>
                        {t.description && (
                          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{t.description}</p>
                        )}
                        <p className="mt-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {soldOut ? 'Sold out' : `${t.remainingQuantity} of ${t.totalQuantity} left`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step B: Dynamic Registration Form */}
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
                  2. Participant Details
                </h3>

                {submitError && (
                  <div className="mb-5 p-3.5 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg" role="alert">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {(registrationForm.fields || []).map((field) => {
                    const err = fieldErrors[field.key];
                    const fullSpan = field.type === 'long_text' || field.type === 'checkbox' || field.type === 'radio' || field.type === 'file';
                    return (
                      <div key={field.id} className={fullSpan ? 'sm:col-span-2' : ''}>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>

                        {field.type === 'long_text' ? (
                          <textarea
                            rows={3}
                            value={formValues[field.key] ?? ''}
                            onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                            placeholder={field.placeholder}
                            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          />
                        ) : field.type === 'dropdown' ? (
                          <select
                            value={formValues[field.key] ?? ''}
                            onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          >
                            <option value="">Select {field.label}...</option>
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'radio' ? (
                          <div className="flex flex-wrap gap-4 pt-1">
                            {(field.options || []).map((opt) => (
                              <label key={opt} className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                                <input
                                  type="radio"
                                  name={field.key}
                                  value={opt}
                                  checked={formValues[field.key] === opt}
                                  onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                                  className="text-indigo-600 focus:ring-indigo-500"
                                />
                                {opt}
                              </label>
                            ))}
                          </div>
                        ) : field.type === 'checkbox' ? (
                          <div className="flex flex-wrap gap-4 pt-1">
                            {(field.options || []).map((opt) => {
                              const selectedArr: string[] = Array.isArray(formValues[field.key])
                                ? formValues[field.key]
                                : [];
                              const checked = selectedArr.includes(opt);
                              return (
                                <label key={opt} className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const next = e.target.checked
                                        ? [...selectedArr, opt]
                                        : selectedArr.filter((v) => v !== opt);
                                      setFormValues((p) => ({ ...p, [field.key]: next }));
                                    }}
                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                  />
                                  {opt}
                                </label>
                              );
                            })}
                          </div>
                        ) : field.type === 'file' ? (
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                              {uploadingField === field.key ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4" />
                              )}
                              <span>{formValues[field.key] ? 'Replace File' : 'Upload File'}</span>
                              <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,.webp"
                                onChange={(e) => handleFileUpload(field.key, e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            {formValues[field.key] && (
                              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">File attached</span>
                            )}
                          </div>
                        ) : (
                          <input
                            type={
                              field.type === 'short_text'
                                ? 'text'
                                : field.type === 'phone'
                                ? 'tel'
                                : field.type
                            }
                            value={formValues[field.key] ?? ''}
                            onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                            placeholder={field.placeholder}
                            min={field.min}
                            max={field.max}
                            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          />
                        )}

                        {err && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{err}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Instant confirmation ID, scannable QR ticket, and email receipt included.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: primaryColor }}
                  className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Confirming Seat...' : 'Complete Free Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Public Event Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <SafeImage
              src={organization.logo}
              alt={organization.organizationName}
              className="w-7 h-7 rounded object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="font-medium text-slate-700 dark:text-slate-300">Hosted by {organization.organizationName}</span>
          </div>
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Powered by EventHub
          </Link>
        </div>
      </footer>
    </div>
  );
}
