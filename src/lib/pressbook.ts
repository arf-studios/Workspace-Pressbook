import type {
  JournalistDossier,
  LogbookEntry,
  LogbookStatus,
} from '../data/dossiers';

export interface DossierFilterCriteria {
  search: string;
  ph: string;
  desk: string;
}

export interface LogbookFilterCriteria {
  status: 'ALL' | LogbookStatus;
  query: string;
}

export interface LogbookDraftInput {
  title: string;
  org: string;
  dossierId: string;
  location: string;
  date: string;
  time: string;
  status: LogbookStatus;
  brief: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof LogbookDraftInput, string>>;
}

export function filterDossiers(
  dossiers: JournalistDossier[],
  criteria: DossierFilterCriteria,
): JournalistDossier[] {
  const q = criteria.search.trim().toLowerCase();
  return dossiers.filter((d) => {
    const okPh = criteria.ph === 'ALL' || d.ph === criteria.ph;
    const okDesk = criteria.desk === 'ALL' || d.desk === criteria.desk;
    const okSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.ph.toLowerCase().includes(q) ||
      d.desk.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      d.role.toLowerCase().includes(q) ||
      d.summary.toLowerCase().includes(q) ||
      d.coverage.some(
        (c) =>
          c.title.toLowerCase().includes(q) || c.format.toLowerCase().includes(q),
      );
    return okPh && okDesk && okSearch;
  });
}

export function stepDossierSelection(
  filtered: JournalistDossier[],
  currentId: string,
  delta: number,
): string | null {
  if (filtered.length === 0) return null;
  const currentIndex = filtered.findIndex((d) => d.id === currentId);
  const baseIndex = currentIndex === -1 ? 0 : currentIndex;
  const nextIndex = (baseIndex + delta + filtered.length) % filtered.length;
  return filtered[nextIndex].id;
}

export function validateLogbookInput(input: LogbookDraftInput): ValidationResult {
  const errors: Partial<Record<keyof LogbookDraftInput, string>> = {};

  if (!input.title.trim() || input.title.trim().length < 4) {
    errors.title = 'Judul acara atau catatan logbook minimal 4 karakter.';
  }
  if (!input.org.trim()) {
    errors.org = 'Nama instansi, kampus, atau konsultan PR wajib diisi.';
  }
  if (!input.dossierId.trim()) {
    errors.dossierId = 'Pilih jurnalis & Production House sasaran.';
  }
  if (!input.location.trim()) {
    errors.location = 'Lokasi fisik atau tautan pertemuan wajib diisi.';
  }
  if (!input.date.trim()) {
    errors.date = 'Tanggal pelaksanaan wajib dipilih.';
  }
  if (!input.time.trim()) {
    errors.time = 'Jam pelaksanaan (WIB) wajib dipilih.';
  }
  if (!input.brief.trim() || input.brief.trim().length < 10) {
    errors.brief = 'Ringkasan brief minimal 10 karakter agar jelas bagi redaksi.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterLogbookEntries(
  entries: LogbookEntry[],
  criteria: LogbookFilterCriteria,
): LogbookEntry[] {
  const q = criteria.query.trim().toLowerCase();
  return entries.filter((entry) => {
    const okStatus = criteria.status === 'ALL' || entry.status === criteria.status;
    const okQuery =
      !q ||
      entry.id.toLowerCase().includes(q) ||
      entry.title.toLowerCase().includes(q) ||
      entry.org.toLowerCase().includes(q) ||
      entry.target.toLowerCase().includes(q) ||
      entry.location.toLowerCase().includes(q) ||
      entry.brief.toLowerCase().includes(q);
    return okStatus && okQuery;
  });
}

export function sortLogbookEntries(entries: LogbookEntry[]): LogbookEntry[] {
  return [...entries].sort((a, b) => {
    const keyA = `${a.date}T${a.time}`;
    const keyB = `${b.date}T${b.time}`;
    return keyB.localeCompare(keyA);
  });
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

export function formatLogbookCsv(entries: LogbookEntry[]): string {
  const header = [
    'Kode',
    'Judul Acara',
    'Instansi',
    'Jurnalis & PH',
    'Tanggal',
    'Jam (WIB)',
    'Lokasi',
    'Status',
    'Brief',
  ];
  const rows = entries.map((e) =>
    [
      e.id,
      e.title,
      e.org,
      e.target,
      e.date,
      e.time,
      e.location,
      e.status,
      e.brief,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

/**
 * DESIGN.md §6.2 — Parametric page curvature along the spine hinge.
 * x: distance from spine edge [0..width], progress: turn progress [0..1].
 */
export function computeBookPageCurl(
  x: number,
  width: number,
  progress: number,
  maxCurl = 0.085,
): number {
  if (width <= 0) return 0;
  if (x <= 0 || x >= width || progress <= 0 || progress >= 1) return 0;
  return (
    maxCurl *
    Math.sin(Math.PI * (x / width)) *
    Math.sin(Math.PI * progress)
  );
}

export function nextLogbookStatus(current: LogbookStatus): LogbookStatus {
  const order: LogbookStatus[] = ['Terjadwal', 'Ditindaklanjuti', 'Selesai'];
  return order[(order.indexOf(current) + 1) % order.length];
}

export interface WordTypingTimeline {
  wordDelaysMs: number[];
  totalDurationMs: number;
}

/**
 * Deterministic editorial word-by-word typing cadence.
 * Adds a deliberate punctuation breath after sentence-ending periods.
 */
export function computeWordTypingTimeline(
  words: readonly string[],
  initialDelayMs = 220,
  baseWordStepMs = 195,
  sentencePauseMs = 240,
): WordTypingTimeline {
  const wordDelaysMs: number[] = [];
  let cursor = initialDelayMs;

  for (let i = 0; i < words.length; i++) {
    wordDelaysMs.push(cursor);
    const word = words[i];
    const hasSentenceBreak = /[.!?]$/.test(word.trim()) && i < words.length - 1;
    cursor += baseWordStepMs + (hasSentenceBreak ? sentencePauseMs : 0);
  }

  return {
    wordDelaysMs,
    totalDurationMs: words.length > 0 ? cursor : initialDelayMs,
  };
}

export interface HeroScrollChoreographyState {
  heroOpacity: number;
  heroY: number;
  heroScale: number;
  heroBlur: number;
  bookRiseY: number;
  bookScale: number;
  bookOpacity: number;
  book3dLift: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Scroll-linked Hero <-> Explore 3D Book transition curve.
 * As progress moves 0 -> 1, the book rises smoothly from below into center
 * while the sticky hero headline and subheadline recede and fade away.
 */
export function computeHeroScrollChoreography(
  rawProgress: number,
  reducedMotion = false,
): HeroScrollChoreographyState {
  if (reducedMotion) {
    return {
      heroOpacity: 1,
      heroY: 0,
      heroScale: 1,
      heroBlur: 0,
      bookRiseY: 0,
      bookScale: 1,
      bookOpacity: 1,
      book3dLift: 1,
    };
  }

  const p = clamp01(rawProgress);
  const fadeT = smoothstep(0.10, 0.58, p);
  const riseT = smoothstep(0.05, 0.64, p);
  const opacityT = smoothstep(0.04, 0.42, p);

  return {
    heroOpacity: Number((1 - fadeT).toFixed(4)),
    heroY: Number((-54 * fadeT).toFixed(2)),
    heroScale: Number((1 - 0.06 * fadeT).toFixed(4)),
    heroBlur: Number((6.5 * fadeT).toFixed(2)),
    bookRiseY: Number((110 * (1 - riseT)).toFixed(2)),
    bookScale: Number((0.88 + 0.12 * riseT).toFixed(4)),
    bookOpacity: Number((0.22 + 0.78 * opacityT).toFixed(4)),
    book3dLift: Number(riseT.toFixed(4)),
  };
}

export type NavSectionId = 'explore' | 'features' | 'about';

export interface NavSectionOffset {
  id: NavSectionId;
  top: number;
}

/**
 * Resolves the active navigation capsule based on current scrollY + viewport anchor.
 */
export function resolveActiveNavSection(
  scrollY: number,
  sections: readonly NavSectionOffset[],
  activationOffset = 220,
): NavSectionId {
  if (sections.length === 0) return 'explore';
  const cursor = scrollY + activationOffset;
  let active: NavSectionId = sections[0].id;
  for (const sec of sections) {
    if (cursor >= sec.top) {
      active = sec.id;
    }
  }
  return active;
}


