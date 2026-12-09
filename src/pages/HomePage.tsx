import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Menu, RotateCcw, Search, Users, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SafeImage, StatusText, ThemeToggleButton } from '../components/CommonUI';

interface PublicEventSummary {
  _id: string;
  eventName: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  eventMode: string;
  banner: string;
  logo: string;
  registrationStatus: string;
  organizationName: string;
  remainingSeats: number;
  maximumCapacity: number;
  canRegister: boolean;
}

type EventModeFilter = 'ALL' | 'OFFLINE' | 'HYBRID' | 'ONLINE';

interface ModeCounts {
  ALL: number;
  OFFLINE: number;
  HYBRID: number;
  ONLINE: number;
}

export default function HomePage() {
  const { organization } = useAuth();
  const [events, setEvents] = useState<PublicEventSummary[]>([]);
  const [modeCounts, setModeCounts] = useState<ModeCounts>({ ALL: 0, OFFLINE: 0, HYBRID: 0, ONLINE: 0 });
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<EventModeFilter>('ALL');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 180);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchPublicEvents = useCallback(async (query: string, mode: EventModeFilter, initial: boolean) => {
    if (initial) setLoading(true);
    else setFetching(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (query) params.set('search', query);
      if (mode !== 'ALL') params.set('mode', mode);
      const qs = params.toString();
      const data = await apiRequest<{ events: PublicEventSummary[]; modeCounts?: ModeCounts }>(
        `/public/events${qs ? `?${qs}` : ''}`
      );
      setEvents(data.events);
      if (data.modeCounts) {
        setModeCounts(data.modeCounts);
      } else {
        setModeCounts({
          ALL: data.events.length,
          OFFLINE: data.events.filter((e) => e.eventMode === 'OFFLINE').length,
          HYBRID: data.events.filter((e) => e.eventMode === 'HYBRID').length,
          ONLINE: data.events.filter((e) => e.eventMode === 'ONLINE').length,
        });
      }
    } catch {
      setLoadError('Unable to load published events right now.');
    } finally {
      setLoading(false);
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const isInitial = loading && events.length === 0 && !debouncedSearch && modeFilter === 'ALL';
    if (active) {
      fetchPublicEvents(debouncedSearch, modeFilter, isInitial);
    }
    return () => {
      active = false;
    };
  }, [debouncedSearch, modeFilter, fetchPublicEvents]);

  const hasActiveFilters = Boolean(search.trim()) || modeFilter !== 'ALL';

  function resetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setModeFilter('ALL');
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              onClick={() => {
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              EventHub
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-2.5 ml-auto" aria-label="Primary navigation">
            <Link
              to="/login"
              className="px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Organizer Sign In
            </Link>
            <Link
              to="/admin/login"
              className="px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Admin Console
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            {organization ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-block"
              >
                Open Dashboard
              </Link>
            ) : (
              <Link
                to="/signup"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-block"
              >
                Create Organization
              </Link>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1 text-sm font-medium"
            aria-label="Mobile navigation"
          >
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white"
            >
              Organizer Sign In
            </Link>
            <Link
              to="/admin/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white"
            >
              Admin Console
            </Link>
          </nav>
        )}
      </header>

      {/* Hero Split Section */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-indigo-700 dark:text-indigo-400 mb-3">
              Event Management &amp; Registration Platform
            </p>
            <h1
              className="font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)', textWrap: 'balance' }}
            >
              Launch event websites and manage registrations without writing code.
            </h1>
            <p className="mt-5 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Build tailored landing pages with live theme controls, configure dynamic registration forms, manage free ticket categories with atomic seat protection, and export participant rosters to CSV.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={organization ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
              >
                {organization ? 'Go to Workspace' : 'Start Hosting Free'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#discover"
                className="px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Browse Live Events
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 relative">
              <SafeImage
                src="/src/assets/images/hero_tech_conference_1796797891783.jpg"
                alt="Conference keynote auditorium hosted on EventHub"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                <p className="text-xs font-medium text-indigo-200">
                  Featured Public Showcase · Bengaluru &amp; Online
                </p>
                <p className="font-display text-xl sm:text-2xl font-bold mt-1">
                  TechFest Summit 2027
                </p>
                <div className="mt-3">
                  <Link
                    to="/event/techfest-2027"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-white underline underline-offset-4 hover:text-indigo-200 transition-colors"
                  >
                    Visit live event page
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Published Events Directory */}
      <section id="discover" className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Published Events
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Explore active public event pages and register for free passes in seconds.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search published events"
                placeholder="Search events, venue, or host..."
                className="pl-9 pr-8 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-lg">
              {(['ALL', 'OFFLINE', 'HYBRID', 'ONLINE'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={modeFilter === mode}
                  onClick={() => setModeFilter(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                    modeFilter === mode
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{mode === 'ALL' ? 'All Modes' : mode.charAt(0) + mode.slice(1).toLowerCase()}</span>
                  {!loading && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        modeFilter === mode
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {modeCounts[mode]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 animate-pulse">
                <div className="h-44 bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                  <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="mt-10 py-14 text-center border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{loadError}</p>
            <button
              type="button"
              onClick={() => fetchPublicEvents(debouncedSearch, modeFilter, true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Try Again
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="mt-10 py-14 px-6 text-center border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">No matching published events</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {hasActiveFilters
                ? 'No published events match your current search query or selected event mode.'
                : 'No events are currently published. Create and publish an event from the organizer dashboard.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Search &amp; Filters
                </button>
              )}
              <Link
                to={organization ? '/dashboard/events/new' : '/signup'}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                {organization ? 'Create & Publish Event' : 'Host an Event'}
              </Link>
            </div>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8 transition-opacity ${
              fetching ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {events.map((ev) => (
              <Link
                key={ev._id}
                to={`/event/${ev.slug}`}
                className="group border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-500/60 transition-colors flex flex-col"
              >
                <div className="h-48 overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <SafeImage
                    src={ev.banner}
                    alt={ev.eventName}
                    fallbackTitle={ev.eventName}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {ev.category} · {ev.eventMode}
                    </span>
                    <StatusText
                      tone={ev.canRegister ? 'success' : 'warning'}
                      label={ev.canRegister ? 'Open' : 'Closed'}
                    />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
                    {ev.eventName}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {ev.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="tabular-nums">
                        {ev.eventDate} · {ev.startTime} – {ev.endTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium tabular-nums">
                        <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        {ev.remainingSeats} of {ev.maximumCapacity} seats left
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold group-hover:underline">
                        View page
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Capabilities Section */}
      <section id="capabilities" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Built for end-to-end event operations
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every organization gets an isolated workspace backed by strict backend ownership validation, live capacity control, and customizable public websites.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Visual Landing Page Builder',
                desc: 'Choose templates, edit section copy, upload banners, reorder blocks via drag-and-drop or controls, and preview before publishing.',
              },
              {
                num: '02',
                title: 'Dynamic Registration Forms',
                desc: 'Add short text, dropdowns, radios, checkboxes, numbers, dates, and file uploads with synchronized client and backend validation.',
              },
              {
                num: '03',
                title: 'Atomic Ticket Inventory',
                desc: 'Create General, Student, and VIP passes with date windows and serialized atomic updates that prevent overbooking.',
              },
              {
                num: '04',
                title: 'Participant CRM & CSV Export',
                desc: 'Inspect full submissions, filter by ticket pass or registration date, generate QR tickets, and export rosters to CSV.',
              },
            ].map((item) => (
              <div key={item.num} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">{item.num}</p>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-100">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <p className="font-display font-semibold text-slate-900 dark:text-slate-100">EventHub</p>
          <div className="flex items-center gap-6">
            <Link to="/signup" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Organization Signup
            </Link>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Organizer Sign In
            </Link>
            <Link to="/admin/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Admin Console
            </Link>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">Addon Shareware Technical Assignment · 2026</p>
        </div>
      </footer>
    </div>
  );
}
