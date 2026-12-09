import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { EventDocument, EventMode } from '../types/eventhub';
import { ImageUploadField } from '../components/CommonUI';

interface DraftTicket {
  categoryName: string;
  description: string;
  totalQuantity: number;
}

const STEPS = ['Basic Details', 'Venue & Contact', 'Branding & Media', 'Tickets & Dates'];

export default function CreateEventWizardPage() {
  const navigate = useNavigate();
  const { organization, pushToast } = useAuth();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const defaultDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const todayDate = new Date().toISOString().slice(0, 10);

  const [eventName, setEventName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Technology & Engineering');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('17:30');

  const [eventMode, setEventMode] = useState<EventMode>('OFFLINE');
  const [venue, setVenue] = useState('');
  const [organizerDetails, setOrganizerDetails] = useState(organization?.organizationName || '');
  const [contactEmail, setContactEmail] = useState(organization?.email || '');
  const [contactPhone, setContactPhone] = useState(organization?.phone || '');
  const [contactWebsite, setContactWebsite] = useState('');

  const [banner, setBanner] = useState('/src/assets/images/hero_tech_conference_1796797891783.jpg');
  const [logo, setLogo] = useState(organization?.logo || '/src/assets/images/org_logo_nexus_1796797892452.jpg');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [promoVideoUrl, setPromoVideoUrl] = useState('');

  const [maximumCapacity, setMaximumCapacity] = useState(200);
  const [registrationStartDate, setRegistrationStartDate] = useState(todayDate);
  const [registrationEndDate, setRegistrationEndDate] = useState(defaultDate);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [tickets, setTickets] = useState<DraftTicket[]>([
    { categoryName: 'General Pass', description: 'Complimentary standard attendee entry.', totalQuantity: 100 },
    { categoryName: 'Student Pass', description: 'Complimentary seat for students.', totalQuantity: 70 },
    { categoryName: 'VIP Pass', description: 'Priority front seating and speaker lounge access.', totalQuantity: 30 },
  ]);

  function autoSlug(name: string) {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  function validateStep(currentStep: number): boolean {
    setError('');
    if (currentStep === 0) {
      if (eventName.trim().length < 3) {
        setError('Event name must be at least 3 characters.');
        return false;
      }
      if (description.trim().length < 10) {
        setError('Please enter a brief event description (at least 10 characters).');
        return false;
      }
      if (!eventDate) {
        setError('Please select an event date.');
        return false;
      }
    }
    if (currentStep === 1) {
      if (venue.trim().length < 2) {
        setError('Please provide a venue or online platform location.');
        return false;
      }
      if (!contactEmail.trim()) {
        setError('Contact email is required.');
        return false;
      }
    }
    if (currentStep === 3) {
      if (maximumCapacity < 1) {
        setError('Maximum capacity must be at least 1.');
        return false;
      }
      if (tickets.length === 0 || tickets.some((t) => !t.categoryName.trim() || t.totalQuantity < 1)) {
        setError('Add at least one valid ticket category with quantity >= 1.');
        return false;
      }
    }
    return true;
  }

  function handleNext() {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(3)) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest<{ event: EventDocument }>('/events', {
        method: 'POST',
        auth: 'org',
        body: {
          eventName: eventName.trim(),
          slug: slug.trim() || autoSlug(eventName),
          category,
          description: description.trim(),
          eventDate,
          startTime,
          endTime,
          eventMode,
          venue: venue.trim(),
          organizerDetails: organizerDetails.trim(),
          contactInformation: {
            email: contactEmail.trim(),
            phone: contactPhone.trim(),
            website: contactWebsite.trim(),
          },
          banner,
          logo,
          galleryImages,
          promoVideoUrl: promoVideoUrl.trim(),
          maximumCapacity: Number(maximumCapacity),
          registrationStartDate,
          registrationEndDate,
          published: publishImmediately,
          initialTickets: tickets,
        },
      });
      pushToast('success', `Event "${data.event.eventName}" created.`);
      navigate(`/dashboard/events/${data.event._id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create event.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    'w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Create New Event</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Complete the four-step setup wizard, then customize your landing page and registration form in the Event Studio.
        </p>
      </div>

      {/* Stepper */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((label, idx) => {
            const active = idx === step;
            const completed = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => idx < step && setStep(idx)}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg text-left transition-colors ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : completed
                    ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                    completed
                      ? 'bg-emerald-600 text-white'
                      : active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                <span className="text-xs font-semibold truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-xl" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Step 1 */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Event Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => {
                    setEventName(e.target.value);
                    if (!slug || slug === autoSlug(eventName)) setSlug(autoSlug(e.target.value));
                  }}
                  placeholder="TechFest Summit 2027"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Public URL Slug
                </label>
                <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-950 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500">
                  <span className="px-3 py-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700">
                    /event/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(autoSlug(e.target.value))}
                    placeholder="techfest-2027"
                    className="w-full px-3 py-2.5 text-sm font-mono bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputCls}
                >
                  <option>Technology &amp; Engineering</option>
                  <option>Design &amp; Product</option>
                  <option>Business &amp; Startups</option>
                  <option>University &amp; Hackathon</option>
                  <option>Workshop &amp; Bootcamp</option>
                  <option>Community &amp; Networking</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Event Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div>
              <label className={labelCls}>
                Event Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the agenda, target audience, and key outcomes of your event."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className={labelCls}>Event Format</label>
              <div className="grid grid-cols-3 gap-3">
                {(['OFFLINE', 'ONLINE', 'HYBRID'] as EventMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEventMode(mode)}
                    className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
                      eventMode === mode
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mode.charAt(0) + mode.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>
                Venue / Platform Location <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder={eventMode === 'ONLINE' ? 'Zoom / Google Meet Live Stream' : 'Convention Hall, Bengaluru'}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Organizer Details</label>
              <textarea
                rows={2}
                value={organizerDetails}
                onChange={(e) => setOrganizerDetails(e.target.value)}
                placeholder="Department, student club, or team hosting this event"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>
                  Contact Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Contact Phone</label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Website (optional)</label>
                <input
                  type="url"
                  value={contactWebsite}
                  onChange={(e) => setContactWebsite(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 2 && (
          <div className="space-y-6">
            <ImageUploadField
              label="Event Banner Image"
              value={banner}
              onChange={setBanner}
              aspect="wide"
              hint="Recommended 16:9 landscape image. Displayed on your public landing page hero."
            />

            <ImageUploadField
              label="Event Logo"
              value={logo}
              onChange={setLogo}
              aspect="square"
              hint="Square emblem displayed on headers and attendee QR tickets."
            />

            <div>
              <label className={labelCls}>
                Promotional Video URL (optional)
              </label>
              <input
                type="url"
                value={promoVideoUrl}
                onChange={(e) => setPromoVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>
                Additional Event Gallery Images (optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  placeholder="Paste gallery image URL"
                  className="flex-1 px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newGalleryUrl.trim()) return;
                    setGalleryImages((prev) => [...prev, newGalleryUrl.trim()]);
                    setNewGalleryUrl('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Add
                </button>
              </div>
              {galleryImages.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {galleryImages.map((img, i) => (
                    <div key={`${img}-${i}`} className="relative w-24 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                      <img src={img} alt="Gallery" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setGalleryImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 p-0.5 bg-slate-900/75 text-white rounded"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 4 */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>
                  Maximum Capacity <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={maximumCapacity}
                  onChange={(e) => setMaximumCapacity(Number(e.target.value))}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Registration Opens
                </label>
                <input
                  type="date"
                  value={registrationStartDate}
                  onChange={(e) => setRegistrationStartDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Registration Closes
                </label>
                <input
                  type="date"
                  value={registrationEndDate}
                  onChange={(e) => setRegistrationEndDate(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Free Ticket Categories</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">All passes are complimentary. Atomic seat inventory prevents overbooking.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTickets((prev) => [
                      ...prev,
                      { categoryName: 'New Pass', description: '', totalQuantity: 25 },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 rounded-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Pass
                </button>
              </div>

              <div className="space-y-3">
                {tickets.map((t, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <input
                      type="text"
                      value={t.categoryName}
                      onChange={(e) =>
                        setTickets((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, categoryName: e.target.value } : item))
                        )
                      }
                      placeholder="Pass name"
                      className="sm:col-span-4 px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-md"
                    />
                    <input
                      type="text"
                      value={t.description}
                      onChange={(e) =>
                        setTickets((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                        )
                      }
                      placeholder="Short pass description"
                      className="sm:col-span-5 px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-md"
                    />
                    <div className="sm:col-span-3 flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={t.totalQuantity}
                        onChange={(e) =>
                          setTickets((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, totalQuantity: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                      {tickets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setTickets((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          aria-label="Remove ticket category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
              />
              Publish immediately upon creation (otherwise save as draft while you design the landing page)
            </label>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Creating Event...' : 'Create Event & Open Studio'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
