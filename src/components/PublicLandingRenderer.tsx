import React, { useState } from 'react';
import { Calendar, ChevronDown, Clock, Globe, Mail, MapPin, Phone, PlayCircle, Users } from 'lucide-react';
import type { EventDocument, LandingPageSection, ThemeConfiguration } from '../types/eventhub';
import { SafeImage } from './CommonUI';

interface RendererProps {
  event: EventDocument;
  organizationName?: string;
  sections: LandingPageSection[];
  theme: ThemeConfiguration;
  banner: string;
  logo: string;
  galleryImages?: string[];
  remainingSeats?: number;
  maximumCapacity?: number;
  canRegister?: boolean;
  onCtaClick?: () => void;
  previewMode?: boolean;
}

export default function PublicLandingRenderer({
  event,
  organizationName,
  sections,
  theme,
  banner,
  logo,
  galleryImages = [],
  remainingSeats,
  maximumCapacity,
  canRegister = true,
  onCtaClick,
  previewMode = false,
}: RendererProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const visibleSections = [...sections]
    .filter((s) => s.visible !== false)
    .sort((a, b) => a.order - b.order);

  const primary = theme.primaryColor || '#4f46e5';
  const bg = theme.backgroundColor || '#ffffff';
  const surface = theme.surfaceColor || '#f8fafc';
  const textColor = theme.textColor || '#0f172a';
  const isBold = theme.template === 'bold-conference';
  const isEditorial = theme.template === 'editorial-minimal';

  return (
    <div
      style={{
        backgroundColor: bg,
        color: textColor,
        fontFamily: theme.fontFamily || 'Plus Jakarta Sans, sans-serif',
      }}
      className="w-full"
    >
      {/* Event Hero */}
      {theme.heroStyle === 'full-bleed' ? (
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0">
            <SafeImage
              src={banner}
              alt={event.eventName}
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/30" />
          </div>
          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
            <div className="flex items-center gap-3 mb-6">
              {logo && (
                <SafeImage
                  src={logo}
                  alt="Event logo"
                  className="w-11 h-11 rounded-lg object-cover bg-white p-0.5 shrink-0"
                />
              )}
              <p className="text-sm font-medium text-white/85">
                {organizationName || event.organizerDetails || event.category} · {event.eventMode}
              </p>
            </div>
            <h1
              className="font-bold tracking-tight leading-[1.08] max-w-3xl"
              style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)', textWrap: 'balance' }}
            >
              {theme.heroHeading || event.eventName}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
              {theme.heroSubheading || event.description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-white/90">
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Calendar className="w-4 h-4 opacity-80" />
                {event.eventDate}
              </span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Clock className="w-4 h-4 opacity-80" />
                {event.startTime} – {event.endTime}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 opacity-80" />
                {event.venue}
              </span>
              {typeof remainingSeats === 'number' && (
                <span className="inline-flex items-center gap-2 font-medium tabular-nums">
                  <Users className="w-4 h-4 opacity-80" />
                  {remainingSeats} of {maximumCapacity ?? event.maximumCapacity} seats remaining
                </span>
              )}
            </div>
            <div className="mt-9">
              <button
                type="button"
                onClick={onCtaClick}
                disabled={!canRegister && !previewMode}
                style={{ backgroundColor: primary }}
                className="px-6 py-3.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50 whitespace-nowrap"
              >
                {canRegister || previewMode ? theme.ctaLabel || 'Register Now' : 'Registration Closed'}
              </button>
            </div>
          </div>
        </section>
      ) : theme.heroStyle === 'centered' ? (
        <section
          className="border-b border-black/10"
          style={{ backgroundColor: isBold ? '#0f172a' : surface, color: isBold ? '#ffffff' : textColor }}
        >
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center">
            {logo && (
              <SafeImage
                src={logo}
                alt="Event logo"
                className="w-14 h-14 rounded-xl object-cover mx-auto mb-5 border border-black/10 bg-white"
              />
            )}
            <p className="text-xs font-semibold opacity-75">
              {event.category} · {event.eventMode} · {event.eventDate}
            </p>
            <h1
              className="mt-3 font-bold tracking-tight leading-[1.08] max-w-3xl mx-auto"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
            >
              {theme.heroHeading || event.eventName}
            </h1>
            <p className="mt-4 text-base sm:text-lg opacity-80 max-w-2xl mx-auto leading-relaxed">
              {theme.heroSubheading || event.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm opacity-85">
              <span className="tabular-nums">{event.startTime} – {event.endTime}</span>
              <span>·</span>
              <span>{event.venue}</span>
              {typeof remainingSeats === 'number' && (
                <>
                  <span>·</span>
                  <span className="tabular-nums font-medium">{remainingSeats} seats left</span>
                </>
              )}
            </div>
            <div className="mt-8">
              <button
                type="button"
                onClick={onCtaClick}
                disabled={!canRegister && !previewMode}
                style={{ backgroundColor: primary }}
                className="px-6 py-3.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50"
              >
                {canRegister || previewMode ? theme.ctaLabel || 'Register Now' : 'Registration Closed'}
              </button>
            </div>
            {banner && (
              <div className="mt-12 rounded-2xl overflow-hidden border border-black/10 aspect-[16/8]">
                <SafeImage src={banner} alt={event.eventName} className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </section>
      ) : (
        <section
          className="border-b border-black/10"
          style={{ backgroundColor: isBold ? '#0f172a' : surface, color: isBold ? '#ffffff' : textColor }}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-4">
                {logo && (
                  <SafeImage
                    src={logo}
                    alt="Event logo"
                    className="w-10 h-10 rounded-lg object-cover border border-black/10 bg-white shrink-0"
                  />
                )}
                <span className="text-xs font-medium opacity-75">
                  {organizationName || event.category} · {event.eventMode}
                </span>
              </div>
              <h1
                className="font-bold tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              >
                {theme.heroHeading || event.eventName}
              </h1>
              <p className="mt-4 text-base opacity-80 leading-relaxed">
                {theme.heroSubheading || event.description}
              </p>
              <div className="mt-6 space-y-2 text-sm opacity-85">
                <p className="flex items-center gap-2 tabular-nums">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: isBold ? '#a5b4fc' : primary }} />
                  {event.eventDate} · {event.startTime} – {event.endTime}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: isBold ? '#a5b4fc' : primary }} />
                  {event.venue}
                </p>
                {typeof remainingSeats === 'number' && (
                  <p className="flex items-center gap-2 font-medium tabular-nums">
                    <Users className="w-4 h-4 shrink-0" style={{ color: isBold ? '#a5b4fc' : primary }} />
                    {remainingSeats} of {maximumCapacity ?? event.maximumCapacity} complimentary seats available
                  </p>
                )}
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={onCtaClick}
                  disabled={!canRegister && !previewMode}
                  style={{ backgroundColor: primary }}
                  className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  {canRegister || previewMode ? theme.ctaLabel || 'Reserve Your Pass' : 'Registration Closed'}
                </button>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-black/10">
                <SafeImage src={banner} alt={event.eventName} className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Promo Video Strip if configured */}
      {event.promoVideoUrl && (
        <div className="border-b border-black/10" style={{ backgroundColor: surface }}>
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4 text-sm">
            <span className="font-medium opacity-80">Official Event Preview Video</span>
            <a
              href={event.promoVideoUrl}
              target="_blank"
              rel="noreferrer"
              style={{ color: primary }}
              className="inline-flex items-center gap-1.5 font-semibold hover:underline"
            >
              <PlayCircle className="w-4 h-4" />
              Watch Promo Video
            </a>
          </div>
        </div>
      )}

      {/* Dynamic Sections */}
      <div className="divide-y divide-black/10">
        {visibleSections.map((section, idx) => {
          const alternateBg = idx % 2 === 1 && !isEditorial ? surface : bg;
          return (
            <section
              key={section.id}
              id={`section-${section.id}`}
              style={{ backgroundColor: alternateBg }}
              className="py-14 sm:py-16"
            >
              <div className="max-w-6xl mx-auto px-5 sm:px-8">
                <div className="max-w-2xl mb-8">
                  <p className="font-mono text-xs font-semibold mb-1.5" style={{ color: primary }}>
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{section.title}</h2>
                  {section.subtitle && (
                    <p className="mt-2 text-sm opacity-75 leading-relaxed">{section.subtitle}</p>
                  )}
                </div>

                {/* About / Custom */}
                {(section.type === 'about' || section.type === 'custom') && (
                  <div className="max-w-3xl text-base leading-relaxed opacity-85 whitespace-pre-line">
                    {section.body || event.description}
                  </div>
                )}

                {/* Highlights */}
                {section.type === 'highlights' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {(section.highlights || []).map((hl) => (
                      <div
                        key={hl.id}
                        style={{ backgroundColor: bg }}
                        className="p-6 rounded-xl border border-black/10"
                      >
                        <h3 className="text-base font-bold">{hl.title}</h3>
                        <p className="mt-2 text-sm opacity-75 leading-relaxed">{hl.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Schedule */}
                {section.type === 'schedule' && (
                  <div className="divide-y divide-black/10 border-t border-b border-black/10">
                    {(section.schedule || []).map((item) => (
                      <div
                        key={item.id}
                        className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-start"
                      >
                        <div className="md:col-span-3 font-mono text-sm font-semibold tabular-nums" style={{ color: primary }}>
                          {item.time}
                        </div>
                        <div className="md:col-span-9">
                          <h3 className="text-base font-bold">{item.title}</h3>
                          {item.speaker && (
                            <p className="text-xs font-medium opacity-70 mt-0.5">{item.speaker}</p>
                          )}
                          {item.description && (
                            <p className="mt-1.5 text-sm opacity-75 leading-relaxed">{item.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Speakers */}
                {section.type === 'speakers' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {(section.speakers || []).map((spk) => (
                      <div
                        key={spk.id}
                        style={{ backgroundColor: bg }}
                        className="p-6 rounded-xl border border-black/10 flex flex-col gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <SafeImage
                            src={spk.photo}
                            alt={spk.name}
                            className="w-16 h-16 rounded-xl object-cover border border-black/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="text-base font-bold truncate">{spk.name}</h3>
                            <p className="text-xs font-medium opacity-75">{spk.role}</p>
                            <p className="text-xs opacity-60">{spk.company}</p>
                          </div>
                        </div>
                        {spk.bio && <p className="text-sm opacity-80 leading-relaxed">{spk.bio}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Sponsors */}
                {section.type === 'sponsors' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                    {(section.sponsors || []).map((sp) => (
                      <div
                        key={sp.id}
                        style={{ backgroundColor: bg }}
                        className="p-6 rounded-xl border border-black/10 flex flex-col justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold opacity-60">{sp.tier}</p>
                          <p className="mt-1.5 text-lg font-bold">{sp.name}</p>
                        </div>
                        {sp.website && (
                          <a
                            href={sp.website}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: primary }}
                            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            Visit Partner
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Venue */}
                {section.type === 'venue' && (
                  <div
                    style={{ backgroundColor: bg }}
                    className="p-6 sm:p-8 rounded-xl border border-black/10 grid grid-cols-1 md:grid-cols-2 gap-6"
                  >
                    <div>
                      <p className="text-xs font-semibold opacity-60">Location · {event.eventMode}</p>
                      <h3 className="mt-1 text-xl font-bold">
                        {section.venueDetails?.name || event.venue}
                      </h3>
                      <p className="mt-2 text-sm opacity-80">
                        {section.venueDetails?.address || event.venue}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold opacity-60">Access &amp; Directions</p>
                      <p className="mt-2 text-sm opacity-80 leading-relaxed">
                        {section.venueDetails?.directions ||
                          'Venue check-in opens 30 minutes prior to the scheduled start time.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* FAQs */}
                {section.type === 'faq' && (
                  <div className="divide-y divide-black/10 border-t border-b border-black/10 max-w-3xl">
                    {(section.faqs || []).map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div key={faq.id} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                            className="w-full flex items-center justify-between gap-4 text-left font-semibold text-base"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-2.5 text-sm opacity-80 leading-relaxed">{faq.answer}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Contact */}
                {section.type === 'contact' && (
                  <div
                    style={{ backgroundColor: bg }}
                    className="p-6 sm:p-8 rounded-xl border border-black/10 grid grid-cols-1 md:grid-cols-3 gap-6"
                  >
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 mt-0.5 shrink-0" style={{ color: primary }} />
                      <div>
                        <p className="text-xs opacity-60">Email</p>
                        <p className="text-sm font-semibold mt-0.5 break-all">
                          {section.contactDetails?.email || event.contactInformation?.email || '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 mt-0.5 shrink-0" style={{ color: primary }} />
                      <div>
                        <p className="text-xs opacity-60">Phone</p>
                        <p className="text-sm font-semibold mt-0.5">
                          {section.contactDetails?.phone || event.contactInformation?.phone || '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Globe className="w-5 h-5 mt-0.5 shrink-0" style={{ color: primary }} />
                      <div>
                        <p className="text-xs opacity-60">Notes</p>
                        <p className="text-sm opacity-80 mt-0.5">
                          {section.contactDetails?.notes || 'Reach out for team or accessibility requests.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Gallery */}
                {section.type === 'gallery' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(section.galleryImages?.length ? section.galleryImages : galleryImages).map((img, i) => (
                      <div key={`${img}-${i}`} className="aspect-[16/10] rounded-xl overflow-hidden border border-black/10">
                        <SafeImage src={img} alt={`Event gallery ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
