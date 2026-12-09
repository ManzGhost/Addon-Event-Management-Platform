import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Palette,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type {
  EventDocument,
  LandingPageSection,
  LandingSectionType,
  ThemeConfiguration,
} from '../types/eventhub';
import { ImageUploadField } from './CommonUI';
import PublicLandingRenderer from './PublicLandingRenderer';

const SECTION_TEMPLATES: Array<{ type: LandingSectionType; label: string }> = [
  { type: 'about', label: 'About the Event' },
  { type: 'highlights', label: 'Event Highlights' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faq', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
  { type: 'gallery', label: 'Photo Gallery' },
  { type: 'custom', label: 'Custom Text Block' },
];

function createEmptySection(type: LandingSectionType, order: number): LandingPageSection {
  const id = `sec-${type}-${Date.now().toString(36)}`;
  const titleMap: Record<LandingSectionType, string> = {
    about: 'About the Event',
    highlights: 'Event Highlights',
    schedule: 'Event Schedule',
    speakers: 'Speakers & Guests',
    sponsors: 'Sponsors & Partners',
    venue: 'Venue Details',
    faq: 'Frequently Asked Questions',
    contact: 'Contact Information',
    gallery: 'Event Gallery',
    custom: 'Additional Information',
  };

  const base: LandingPageSection = {
    id,
    type,
    title: titleMap[type],
    subtitle: '',
    visible: true,
    order,
  };

  if (type === 'about' || type === 'custom') base.body = 'Describe your event goals, topics, and takeaways here.';
  if (type === 'highlights') base.highlights = [{ id: `hl-${Date.now()}`, title: 'Key Takeaway', description: 'Explain why attendees should join.' }];
  if (type === 'schedule') base.schedule = [{ id: `sch-${Date.now()}`, time: '10:00 AM', title: 'Session Title', speaker: '', description: 'Session overview.' }];
  if (type === 'speakers') base.speakers = [{ id: `spk-${Date.now()}`, name: 'Speaker Name', role: 'Role', company: 'Organization', bio: 'Short speaker bio.', photo: '' }];
  if (type === 'sponsors') base.sponsors = [{ id: `sp-${Date.now()}`, name: 'Partner Name', tier: 'Gold Sponsor', website: '' }];
  if (type === 'venue') base.venueDetails = { name: 'Main Auditorium', address: 'City Center', directions: 'Directions and parking notes.' };
  if (type === 'faq') base.faqs = [{ id: `faq-${Date.now()}`, question: 'Who can attend?', answer: 'Open to all registered attendees.' }];
  if (type === 'contact') base.contactDetails = { email: 'events@organization.org', phone: '', notes: '' };
  if (type === 'gallery') base.galleryImages = ['/src/assets/images/event_design_summit_1796797891754.jpg'];
  return base;
}

export default function LandingPageBuilder({
  event,
  onSaved,
}: {
  event: EventDocument;
  onSaved: (updated: Partial<EventDocument>) => void;
}) {
  const { organization, pushToast } = useAuth();
  const [sections, setSections] = useState<LandingPageSection[]>(event.landingPageSections || []);
  const [theme, setTheme] = useState<ThemeConfiguration>(event.themeConfiguration);
  const [banner, setBanner] = useState(event.banner || '');
  const [logo, setLogo] = useState(event.logo || '');
  const [selectedId, setSelectedId] = useState<string>('__theme__');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  useEffect(() => {
    setSections(event.landingPageSections || []);
    setTheme(event.themeConfiguration);
    setBanner(event.banner || '');
    setLogo(event.logo || '');
  }, [event._id]);

  const selectedSection = sections.find((s) => s.id === selectedId) || null;

  function updateSection(id: string, patch: Partial<LandingPageSection>) {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((item, idx) => ({ ...item, order: idx }));
    });
  }

  function handleDrop(targetIndex: number) {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    setSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(draggedIndex, 1);
      copy.splice(targetIndex, 0, moved);
      return copy.map((item, idx) => ({ ...item, order: idx }));
    });
    setDraggedIndex(null);
  }

  function addSection(type: LandingSectionType) {
    const created = createEmptySection(type, sections.length);
    setSections((prev) => [...prev, created]);
    setSelectedId(created.id);
    setAddMenuOpen(false);
  }

  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id).map((s, idx) => ({ ...s, order: idx })));
    if (selectedId === id) setSelectedId('__theme__');
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        landingPageSections: sections.map((s, idx) => ({ ...s, order: idx })),
        themeConfiguration: theme,
        banner,
        logo,
      };
      const data = await apiRequest<{
        landingPageSections: LandingPageSection[];
        themeConfiguration: ThemeConfiguration;
        banner: string;
        logo: string;
      }>(`/events/${event._id}/landing-page`, {
        method: 'PUT',
        auth: 'org',
        body: payload,
      });
      onSaved(data);
      pushToast('success', 'Landing page changes saved and synced to the public event URL.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to save landing page.');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Visual Landing Page Builder</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Drag or reorder sections, edit headings and colors, preview live, and save directly to /event/{event.slug}.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            Live Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Page'}
          </button>
        </div>
      </div>

      {/* Main Split Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Sections & Theme Navigator */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
          <button
            type="button"
            onClick={() => setSelectedId('__theme__')}
            className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-left border transition-colors ${
              selectedId === '__theme__'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-200'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Theme, Hero &amp; Template</p>
              <p className="text-xs opacity-75">Colors, fonts, banner, hero headline</p>
            </div>
          </button>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Page Sections ({sections.length})</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAddMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 rounded-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Section
                </button>
                {addMenuOpen && (
                  <div className="absolute right-0 mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-20">
                    {SECTION_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.type}
                        type="button"
                        onClick={() => addSection(tpl.type)}
                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 hover:text-indigo-700 dark:hover:text-indigo-300"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(idx)}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border transition-colors ${
                    selectedId === sec.id
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                  <button
                    type="button"
                    onClick={() => setSelectedId(sec.id)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <p
                      className={`text-sm font-medium truncate ${
                        sec.visible === false
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {sec.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">{sec.type}</p>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSection(sec.id, { visible: sec.visible === false })}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      title={sec.visible === false ? 'Show section' : 'Hide section'}
                    >
                      {sec.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                      title="Remove section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Inspector Panel */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          {selectedId === '__theme__' ? (
            <>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Theme, Template &amp; Hero</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Customize the visual direction of your public event website.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'modern-summit', name: 'Modern Summit', desc: 'Clean alternating bands and crisp cards' },
                  { id: 'editorial-minimal', name: 'Editorial Minimal', desc: 'High-whitespace typographic layout' },
                  { id: 'bold-conference', name: 'Bold Conference', desc: 'High-contrast dark stage header' },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTheme((t) => ({ ...t, template: tpl.id as ThemeConfiguration['template'] }))}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      theme.template === tpl.id
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{tpl.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tpl.desc}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Hero Layout</label>
                  <select
                    value={theme.heroStyle}
                    onChange={(e) => setTheme((t) => ({ ...t, heroStyle: e.target.value as ThemeConfiguration['heroStyle'] }))}
                    className={inputCls}
                  >
                    <option value="full-bleed">Full-Bleed Photographic Banner</option>
                    <option value="split">Two-Column Split Hero</option>
                    <option value="centered">Centered Editorial Hero</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Font Family</label>
                  <select
                    value={theme.fontFamily}
                    onChange={(e) => setTheme((t) => ({ ...t, fontFamily: e.target.value as ThemeConfiguration['fontFamily'] }))}
                    className={inputCls}
                  >
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans (Geometric Modern)</option>
                    <option value="DM Sans">DM Sans (Clean Humanist)</option>
                    <option value="Georgia, serif">Georgia Serif (Editorial Classic)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { key: 'primaryColor', label: 'Primary Accent' },
                  { key: 'backgroundColor', label: 'Page Background' },
                  { key: 'surfaceColor', label: 'Alternate Surface' },
                  { key: 'textColor', label: 'Text Color' },
                ].map((c) => (
                  <div key={c.key}>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">{c.label}</label>
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-1.5">
                      <input
                        type="color"
                        value={(theme as any)[c.key]}
                        onChange={(e) => setTheme((t) => ({ ...t, [c.key]: e.target.value }))}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{(theme as any)[c.key]}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className={labelCls}>Hero Heading</label>
                  <input
                    type="text"
                    value={theme.heroHeading}
                    onChange={(e) => setTheme((t) => ({ ...t, heroHeading: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Subheading</label>
                  <textarea
                    rows={2}
                    value={theme.heroSubheading}
                    onChange={(e) => setTheme((t) => ({ ...t, heroSubheading: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary CTA Button Label</label>
                  <input
                    type="text"
                    value={theme.ctaLabel}
                    onChange={(e) => setTheme((t) => ({ ...t, ctaLabel: e.target.value }))}
                    className={`${inputCls} max-w-xs`}
                  />
                </div>
              </div>

              <div className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <ImageUploadField label="Custom Event Banner" value={banner} onChange={setBanner} aspect="wide" />
                <ImageUploadField label="Custom Event Logo" value={logo} onChange={setLogo} aspect="square" />
              </div>
            </>
          ) : selectedSection ? (
            <SectionEditor section={selectedSection} onChange={(patch) => updateSection(selectedSection.id, patch)} />
          ) : null}
        </div>
      </div>

      {/* Fullscreen Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex flex-col">
          <div className="h-14 bg-slate-900 text-white px-5 flex items-center justify-between shrink-0 border-b border-slate-800">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-semibold">Live Landing Page Preview</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono text-xs text-slate-300">/event/{event.slug}</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 rounded-md"
            >
              <X className="w-4 h-4" />
              Close Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-white">
            <PublicLandingRenderer
              event={event}
              organizationName={organization?.organizationName}
              sections={sections}
              theme={theme}
              banner={banner}
              logo={logo}
              galleryImages={event.galleryImages}
              remainingSeats={event.remainingSeats}
              maximumCapacity={event.maximumCapacity}
              previewMode
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SectionEditor({
  section,
  onChange,
}: {
  section: LandingPageSection;
  onChange: (patch: Partial<LandingPageSection>) => void;
}) {
  const inputCls =
    'w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const subInputCls =
    'px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5';
  const cardWellCls = 'p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg';
  const addBtnCls =
    'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 rounded-md';

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Edit Section: {section.title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">Section type: {section.type}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Section Heading</label>
          <input
            type="text"
            value={section.title}
            onChange={(e) => onChange({ title: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Section Subtitle</label>
          <input
            type="text"
            value={section.subtitle || ''}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      {/* About / Custom Body */}
      {(section.type === 'about' || section.type === 'custom') && (
        <div>
          <label className={labelCls}>Section Content</label>
          <textarea
            rows={6}
            value={section.body || ''}
            onChange={(e) => onChange({ body: e.target.value })}
            className={inputCls}
          />
        </div>
      )}

      {/* Highlights */}
      {section.type === 'highlights' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Highlight Cards</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  highlights: [
                    ...(section.highlights || []),
                    { id: `hl-${Date.now()}`, title: 'New Highlight', description: '' },
                  ],
                })
              }
              className={addBtnCls}
            >
              <Plus className="w-3.5 h-3.5" /> Add Highlight
            </button>
          </div>
          {(section.highlights || []).map((hl, idx) => (
            <div key={hl.id} className={`${cardWellCls} space-y-2.5`}>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={hl.title}
                  onChange={(e) => {
                    const next = [...(section.highlights || [])];
                    next[idx] = { ...hl, title: e.target.value };
                    onChange({ highlights: next });
                  }}
                  placeholder="Highlight title"
                  className={`flex-1 ${subInputCls}`}
                />
                <button
                  type="button"
                  onClick={() => onChange({ highlights: (section.highlights || []).filter((_, i) => i !== idx) })}
                  className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={hl.description}
                onChange={(e) => {
                  const next = [...(section.highlights || [])];
                  next[idx] = { ...hl, description: e.target.value };
                  onChange({ highlights: next });
                }}
                placeholder="Highlight description"
                className={`w-full ${subInputCls}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* Schedule */}
      {section.type === 'schedule' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Schedule Sessions</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  schedule: [
                    ...(section.schedule || []),
                    { id: `sch-${Date.now()}`, time: '11:00 AM', title: 'New Session', speaker: '', description: '' },
                  ],
                })
              }
              className={addBtnCls}
            >
              <Plus className="w-3.5 h-3.5" /> Add Session
            </button>
          </div>
          {(section.schedule || []).map((item, idx) => (
            <div key={item.id} className={`${cardWellCls} space-y-2.5`}>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={item.time}
                  onChange={(e) => {
                    const next = [...(section.schedule || [])];
                    next[idx] = { ...item, time: e.target.value };
                    onChange({ schedule: next });
                  }}
                  placeholder="09:30 AM"
                  className={`sm:col-span-3 font-mono ${subInputCls}`}
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...(section.schedule || [])];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ schedule: next });
                  }}
                  placeholder="Session title"
                  className={`sm:col-span-5 ${subInputCls}`}
                />
                <input
                  type="text"
                  value={item.speaker || ''}
                  onChange={(e) => {
                    const next = [...(section.schedule || [])];
                    next[idx] = { ...item, speaker: e.target.value };
                    onChange({ schedule: next });
                  }}
                  placeholder="Speaker (optional)"
                  className={`sm:col-span-3 ${subInputCls}`}
                />
                <button
                  type="button"
                  onClick={() => onChange({ schedule: (section.schedule || []).filter((_, i) => i !== idx) })}
                  className="sm:col-span-1 p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={item.description || ''}
                onChange={(e) => {
                  const next = [...(section.schedule || [])];
                  next[idx] = { ...item, description: e.target.value };
                  onChange({ schedule: next });
                }}
                placeholder="Session description"
                className={`w-full ${subInputCls}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* Speakers */}
      {section.type === 'speakers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Speakers &amp; Guests</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  speakers: [
                    ...(section.speakers || []),
                    { id: `spk-${Date.now()}`, name: 'New Speaker', role: '', company: '', bio: '', photo: '' },
                  ],
                })
              }
              className={addBtnCls}
            >
              <Plus className="w-3.5 h-3.5" /> Add Speaker
            </button>
          </div>
          {(section.speakers || []).map((spk, idx) => (
            <div key={spk.id} className={`${cardWellCls} space-y-3`}>
              <div className="flex items-center justify-between gap-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                  <input
                    type="text"
                    value={spk.name}
                    onChange={(e) => {
                      const next = [...(section.speakers || [])];
                      next[idx] = { ...spk, name: e.target.value };
                      onChange({ speakers: next });
                    }}
                    placeholder="Full name"
                    className={subInputCls}
                  />
                  <input
                    type="text"
                    value={spk.role}
                    onChange={(e) => {
                      const next = [...(section.speakers || [])];
                      next[idx] = { ...spk, role: e.target.value };
                      onChange({ speakers: next });
                    }}
                    placeholder="Role / Title"
                    className={subInputCls}
                  />
                  <input
                    type="text"
                    value={spk.company}
                    onChange={(e) => {
                      const next = [...(section.speakers || [])];
                      next[idx] = { ...spk, company: e.target.value };
                      onChange({ speakers: next });
                    }}
                    placeholder="Company / University"
                    className={subInputCls}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ speakers: (section.speakers || []).filter((_, i) => i !== idx) })}
                  className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={spk.bio}
                onChange={(e) => {
                  const next = [...(section.speakers || [])];
                  next[idx] = { ...spk, bio: e.target.value };
                  onChange({ speakers: next });
                }}
                placeholder="Speaker bio"
                className={`w-full ${subInputCls}`}
              />
              <ImageUploadField
                label="Speaker Photo"
                value={spk.photo || ''}
                onChange={(url) => {
                  const next = [...(section.speakers || [])];
                  next[idx] = { ...spk, photo: url };
                  onChange({ speakers: next });
                }}
                aspect="square"
              />
            </div>
          ))}
        </div>
      )}

      {/* Sponsors */}
      {section.type === 'sponsors' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Sponsors</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  sponsors: [
                    ...(section.sponsors || []),
                    { id: `sp-${Date.now()}`, name: 'Sponsor Name', tier: 'Partner', website: '' },
                  ],
                })
              }
              className={addBtnCls}
            >
              <Plus className="w-3.5 h-3.5" /> Add Sponsor
            </button>
          </div>
          {(section.sponsors || []).map((sp, idx) => (
            <div key={sp.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <input
                type="text"
                value={sp.name}
                onChange={(e) => {
                  const next = [...(section.sponsors || [])];
                  next[idx] = { ...sp, name: e.target.value };
                  onChange({ sponsors: next });
                }}
                placeholder="Sponsor name"
                className={`sm:col-span-4 ${subInputCls}`}
              />
              <input
                type="text"
                value={sp.tier}
                onChange={(e) => {
                  const next = [...(section.sponsors || [])];
                  next[idx] = { ...sp, tier: e.target.value };
                  onChange({ sponsors: next });
                }}
                placeholder="Tier (Gold / Platinum)"
                className={`sm:col-span-3 ${subInputCls}`}
              />
              <input
                type="url"
                value={sp.website || ''}
                onChange={(e) => {
                  const next = [...(section.sponsors || [])];
                  next[idx] = { ...sp, website: e.target.value };
                  onChange({ sponsors: next });
                }}
                placeholder="https://..."
                className={`sm:col-span-4 ${subInputCls}`}
              />
              <button
                type="button"
                onClick={() => onChange({ sponsors: (section.sponsors || []).filter((_, i) => i !== idx) })}
                className="sm:col-span-1 p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 justify-self-end"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Venue */}
      {section.type === 'venue' && (
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Venue Name</label>
            <input
              type="text"
              value={section.venueDetails?.name || ''}
              onChange={(e) =>
                onChange({ venueDetails: { ...(section.venueDetails || { name: '', address: '' }), name: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Full Address / Stream Info</label>
            <input
              type="text"
              value={section.venueDetails?.address || ''}
              onChange={(e) =>
                onChange({ venueDetails: { ...(section.venueDetails || { name: '', address: '' }), address: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Directions &amp; Check-In Notes</label>
            <textarea
              rows={3}
              value={section.venueDetails?.directions || ''}
              onChange={(e) =>
                onChange({ venueDetails: { ...(section.venueDetails || { name: '', address: '' }), directions: e.target.value } })
              }
              className={inputCls}
            />
          </div>
        </div>
      )}

      {/* FAQs */}
      {section.type === 'faq' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Questions &amp; Answers</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  faqs: [...(section.faqs || []), { id: `faq-${Date.now()}`, question: 'New Question', answer: '' }],
                })
              }
              className={addBtnCls}
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ
            </button>
          </div>
          {(section.faqs || []).map((faq, idx) => (
            <div key={faq.id} className={`${cardWellCls} space-y-2`}>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...(section.faqs || [])];
                    next[idx] = { ...faq, question: e.target.value };
                    onChange({ faqs: next });
                  }}
                  placeholder="Question"
                  className={`flex-1 ${subInputCls}`}
                />
                <button
                  type="button"
                  onClick={() => onChange({ faqs: (section.faqs || []).filter((_, i) => i !== idx) })}
                  className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => {
                  const next = [...(section.faqs || [])];
                  next[idx] = { ...faq, answer: e.target.value };
                  onChange({ faqs: next });
                }}
                placeholder="Answer"
                className={`w-full ${subInputCls}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* Contact */}
      {section.type === 'contact' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Contact Email</label>
              <input
                type="email"
                value={section.contactDetails?.email || ''}
                onChange={(e) =>
                  onChange({ contactDetails: { ...(section.contactDetails || { email: '', phone: '' }), email: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Contact Phone</label>
              <input
                type="tel"
                value={section.contactDetails?.phone || ''}
                onChange={(e) =>
                  onChange({ contactDetails: { ...(section.contactDetails || { email: '', phone: '' }), phone: e.target.value } })
                }
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Additional Notes</label>
            <textarea
              rows={2}
              value={section.contactDetails?.notes || ''}
              onChange={(e) =>
                onChange({ contactDetails: { ...(section.contactDetails || { email: '', phone: '' }), notes: e.target.value } })
              }
              className={inputCls}
            />
          </div>
        </div>
      )}

      {/* Gallery */}
      {section.type === 'gallery' && (
        <div className="space-y-4">
          <ImageUploadField
            label="Add Gallery Image"
            value=""
            onChange={(url) => {
              if (!url) return;
              onChange({ galleryImages: [...(section.galleryImages || []), url] });
            }}
            aspect="wide"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(section.galleryImages || []).map((img, idx) => (
              <div key={`${img}-${idx}`} className="relative aspect-[16/10] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                <img src={img} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => onChange({ galleryImages: (section.galleryImages || []).filter((_, i) => i !== idx) })}
                  className="absolute top-1.5 right-1.5 p-1 bg-slate-900/75 text-white rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
