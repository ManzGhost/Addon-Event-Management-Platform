import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { ArrowUpRight, ExternalLink, Plus } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { DashboardStats } from '../types/eventhub';
import { EmptyState, StatusText } from '../components/CommonUI';
import { useTheme } from '../context/ThemeContext';

export default function DashboardOverviewPage() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<DashboardStats>('/dashboard/stats', { auth: 'org' })
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard stats.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
          <div className="h-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-xl text-sm text-red-700 dark:text-red-300">
        {error || 'Unable to load dashboard statistics.'}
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Organization Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live metrics across your events, ticket capacities, and participant registrations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/dashboard/events/new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Quick Create Event
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Events', value: stats.totalEvents },
          { label: 'Active Events', value: stats.activeEvents },
          { label: 'Total Registrations', value: stats.totalRegistrations },
          { label: 'Upcoming Events', value: stats.upcomingEventsCount },
          { label: 'Past Events', value: stats.pastEventsCount },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {stats.totalEvents === 0 ? (
        <EmptyState
          title="Create your first event"
          description="Set up an event, customize its landing page and dynamic registration form, configure free ticket passes, and publish your unique public URL."
          actionLabel="Create Event"
          onAction={() => navigate('/dashboard/events/new')}
        />
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="mb-4">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Registration Activity Over Time
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Daily confirmed registrations across your events</p>
              </div>
              {stats.registrationsByDate.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Registration trend will appear once participants register.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.registrationsByDate}>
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

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="mb-4">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Registrations by Event
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Confirmed registrations compared to capacity</p>
              </div>
              {stats.registrationsByEvent.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  No events available for comparison.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.registrationsByEvent}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
                      <XAxis dataKey="eventName" tick={chartAxisTick} />
                      <YAxis allowDecimals={false} tick={chartAxisTick} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="registrations" name="Registered" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming & Past Events + Recent Registrations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Upcoming Events</h2>
                <Link to="/dashboard/events" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300">
                  View all events
                </Link>
              </div>
              {stats.upcomingEvents.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No upcoming events scheduled.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-6 font-medium">Event</th>
                        <th className="py-3 px-4 font-medium">Date</th>
                        <th className="py-3 px-4 font-medium text-right">Registered</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-6 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {stats.upcomingEvents.map((ev) => (
                        <tr key={ev._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-6">
                            <Link
                              to={`/dashboard/events/${ev._id}`}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400"
                            >
                              {ev.eventName}
                            </Link>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">/event/{ev.slug}</p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {ev.eventDate}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                            {ev.totalRegistrations ?? 0} / {ev.maximumCapacity}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusText
                              tone={ev.published ? (ev.registrationStatus === 'OPEN' ? 'success' : 'warning') : 'neutral'}
                              label={ev.published ? (ev.registrationStatus === 'OPEN' ? 'Live' : ev.registrationStatus) : 'Draft'}
                            />
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              <Link
                                to={`/dashboard/events/${ev._id}`}
                                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1"
                              >
                                Manage <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                              {ev.published && (
                                <Link
                                  to={`/event/${ev.slug}`}
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                  title="Open public page"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Recent Registrations</h2>
                <Link to="/dashboard/participants" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300">
                  All participants
                </Link>
              </div>
              {stats.recentRegistrations.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No participants have registered yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recentRegistrations.map((reg) => (
                    <div key={reg._id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{reg.participantName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {reg.eventName} · {reg.ticketCategoryName}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">{reg.registrationId}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">{reg.registrationDate.slice(0, 10)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {stats.pastEvents.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Past Events</h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.pastEvents.map((ev) => (
                  <div key={ev._id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <Link to={`/dashboard/events/${ev._id}`} className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400">
                        {ev.eventName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {ev.eventDate} · {ev.venue}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {ev.totalRegistrations ?? 0} participants
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
