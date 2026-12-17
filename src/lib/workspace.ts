import {
  AGENCY_CONTACT,
  type DossierTheme,
  type JournalistDossier,
} from '../data/dossiers';
import {
  INITIAL_MEDIA_JOURNALISTS,
  MEDIA_BOOK_TEMPLATES,
  resolveMediaBookIdForPh,
  type MediaBookId,
} from '../data/mediaLogBooks';

export type WorkspaceTabId =
  | 'home'
  | 'schedule'
  | 'catalog'
  | 'matching'
  | 'connect'
  | 'favorites'
  | 'history'
  | 'agency';

export type RequestStatus =
  | 'Menunggu agensi'
  | 'Disetujui'
  | 'Ditolak'
  | 'Dibatalkan';

export type EventStatus =
  | 'Menunggu konfirmasi'
  | 'Terkonfirmasi'
  | 'Terlaksana'
  | 'Dibatalkan';

export type HistoryStatus = 'Terlaksana' | 'Dibatalkan';

export interface WorkspaceJournalist extends JournalistDossier {
  mediaBookId: MediaBookId;
  verified: boolean;
  pov: string;
  mediaType: 'TV & Online' | 'Online' | 'Cetak & Online';
}

export interface WorkspaceNote {
  id: string;
  text: string;
  done: boolean;
}

export interface PressConnectRequest {
  id: string;
  jid: string;
  title: string;
  type: string;
  org: string;
  brief: string;
  date: string;
  status: RequestStatus;
}

export interface WorkspaceEvent {
  id: string;
  rid?: string;
  jid: string;
  title: string;
  date: string;
  time: string;
  type: string;
  place: string;
  note: string;
  status: EventStatus;
}

export interface WorkspaceHistoryItem {
  id: string;
  eventId?: string;
  title: string;
  media: string;
  date: string;
  status: HistoryStatus;
  clip: string;
  note: string;
}

export interface AgencySettings {
  name: string;
  pic: string;
  email: string;
  phone: string;
}

export interface WorkspaceState {
  profile: string;
  journalists: WorkspaceJournalist[];
  favs: string[];
  notes: WorkspaceNote[];
  requests: PressConnectRequest[];
  events: WorkspaceEvent[];
  history: WorkspaceHistoryItem[];
  agency: AgencySettings;
}

export const WORKSPACE_STORAGE_KEY = 'pressbook_workspace_v4';

export const WORKSPACE_DESKS = [
  'Politik & Kebijakan',
  'Pendidikan & Kampus',
  'Ekonomi & Bisnis',
  'Teknologi & Startup',
  'Budaya & Gaya Hidup',
] as const;

export const COOPERATION_TYPES = [
  'Press conference',
  'Wawancara',
  'Kerja sama media',
  'Distribusi rilis',
  'Media gathering',
] as const;

const NEW_DOSSIER_THEMES: DossierTheme[] = MEDIA_BOOK_TEMPLATES.map(
  (t) => t.theme,
);

export function formatIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseIso: string, deltaDays: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDate(d);
}

export function formatIdDate(isoDate: string): string {
  if (!isoDate) return 'Belum dijadwalkan';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function createUid(prefix = 'pb'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getGreetingByHour(hour: number = new Date().getHours()): string {
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 19) return 'Selamat Sore';
  return 'Selamat Malam';
}

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'PB'
  );
}

export function createInitialWorkspaceState(
  todayIso: string = formatIsoDate(),
): WorkspaceState {
  const journalists: WorkspaceJournalist[] = INITIAL_MEDIA_JOURNALISTS.map(
    (j) => ({ ...j }),
  );

  return {
    profile: 'Tim Humas',
    journalists,
    favs: ['jrn-k01', 'jrn-n01', 'jrn-c01'],
    notes: [
      {
        id: 'note-1',
        text: 'Siapkan brief & media kit sebelum pengajuan Press Conference peluncuran program.',
        done: false,
      },
      {
        id: 'note-2',
        text: 'Konfirmasi narasumber utama & lembar data klarifikasi untuk sesi wawancara Kompas TV.',
        done: false,
      },
      {
        id: 'note-3',
        text: 'Arsipkan tautan publikasi liputan riset kampus ke Riwayat Kerja Sama.',
        done: true,
      },
    ],
    requests: [
      {
        id: 'req-01',
        jid: 'jrn-k02',
        title: 'Liputan Eksklusif Hilirisasi Riset & Inkubator Inovasi',
        type: 'Wawancara',
        org: 'Tim Humas',
        brief:
          'Wawancara mendalam bersama Direktur Riset mengenai 14 paten terbaru yang siap diadopsi mitra industri nasional.',
        date: addDaysIso(todayIso, -2),
        status: 'Disetujui',
      },
      {
        id: 'req-02',
        jid: 'jrn-c04',
        title: 'Product Spotlight Peluncuran Platform Digital 2026',
        type: 'Press conference',
        org: 'Tim Humas',
        brief:
          'Sesi demo langsung produk dan tanya jawab bersama tim engineering serta founder.',
        date: todayIso,
        status: 'Menunggu agensi',
      },
    ],
    events: [
      {
        id: 'evt-01',
        rid: 'req-01',
        jid: 'jrn-k01',
        title: 'Pertemuan & Media Briefing Kebijakan Digital',
        date: addDaysIso(todayIso, 2),
        time: '10:00',
        type: 'Press conference',
        place: 'Ruang Pers Lantai 3 · Jakarta Pusat',
        note: 'Siapkan materi rilis pers cetak, lembar data infografis, dan juru bicara resmi.',
        status: 'Terkonfirmasi',
      },
      {
        id: 'evt-02',
        jid: 'jrn-n01',
        title: 'Press Conference Klarifikasi & Paparan Riset Nasional',
        date: addDaysIso(todayIso, 5),
        time: '14:00',
        type: 'Press conference',
        place: 'Auditorium Utama & Zoom Hybrid',
        note: 'Koordinasi konfirmasi kehadiran redaksi melalui meja Agensi TMC.',
        status: 'Menunggu konfirmasi',
      },
      {
        id: 'evt-03',
        jid: 'jrn-c01',
        title: 'Evaluasi Kerja Sama Media & Sesi Briefing Ekonomi',
        date: addDaysIso(todayIso, 11),
        time: '09:30',
        type: 'Media gathering',
        place: 'Daring · Google Meet',
        note: 'Diskusi agenda wawancara kuartalan dan jadwal pengambilan gambar lapangan.',
        status: 'Terkonfirmasi',
      },
    ],
    history: [
      {
        id: 'hist-01',
        title: 'Press Conference Peluncuran Program Transformasi',
        media: 'Kompas TV · Detik',
        date: addDaysIso(todayIso, -14),
        status: 'Terlaksana',
        clip: 'https://kompas.tv',
        note: 'Liputan utama tayang tepat waktu dengan 2 tautan berita online dan segmen prime-time.',
      },
      {
        id: 'hist-02',
        title: 'Wawancara Eksklusif Riset & Inovasi Kampus',
        media: 'Narasi',
        date: addDaysIso(todayIso, -26),
        status: 'Terlaksana',
        clip: 'https://narasi.tv',
        note: 'Sesi wawancara daring selesai lancar; video tayang penuh mendapat respons positif.',
      },
      {
        id: 'hist-03',
        title: 'Media Gathering Semester Genap',
        media: 'CNN Indonesia',
        date: addDaysIso(todayIso, -42),
        status: 'Dibatalkan',
        clip: '',
        note: 'Dijadwalkan ulang bulan depan menyesuaikan agenda narasumber utama.',
      },
    ],
    agency: {
      name: 'Temu Media Corp. (TMC)',
      pic: AGENCY_CONTACT.pic,
      email: AGENCY_CONTACT.email,
      phone: AGENCY_CONTACT.whatsapp,
    },
  };
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const fallback = createInitialWorkspaceState();
    return {
      profile:
        typeof parsed.profile === 'string' && parsed.profile.trim()
          ? parsed.profile
          : fallback.profile,
      journalists:
        Array.isArray(parsed.journalists) && parsed.journalists.length > 0
          ? parsed.journalists.map((j) => ({
              ...j,
              mediaBookId: j.mediaBookId ?? resolveMediaBookIdForPh(j.ph),
            }))
          : fallback.journalists,
      favs: Array.isArray(parsed.favs) ? parsed.favs : fallback.favs,
      notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
      requests: Array.isArray(parsed.requests)
        ? parsed.requests
        : fallback.requests,
      events: Array.isArray(parsed.events) ? parsed.events : fallback.events,
      history: Array.isArray(parsed.history) ? parsed.history : fallback.history,
      agency: parsed.agency?.name ? parsed.agency : fallback.agency,
    };
  } catch {
    return createInitialWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function buildNewWorkspaceJournalist(
  existingCount: number,
  input: {
    name: string;
    ph: string;
    desk: string;
    role: string;
    city: string;
    summary: string;
    pov: string;
    mediaType: 'TV & Online' | 'Online' | 'Cetak & Online';
    clipTitle?: string;
    clipDate?: string;
  },
): WorkspaceJournalist {
  const num = existingCount + 1;
  const mediaBookId = resolveMediaBookIdForPh(input.ph);
  const matchingTpl =
    MEDIA_BOOK_TEMPLATES.find((t) => t.id === mediaBookId) ??
    MEDIA_BOOK_TEMPLATES[0];
  const code = `PB-${String(num).padStart(2, '0')}`;
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const theme =
    matchingTpl.theme ??
    NEW_DOSSIER_THEMES[existingCount % NEW_DOSSIER_THEMES.length];
  const deskTag = `#${input.desk.replace(/[^a-zA-Z0-9]+/g, '')}`;
  const mediaTag = `#${input.ph.replace(/[^a-zA-Z0-9]+/g, '')}`;
  const cityTag = `#${input.city.replace(/[^a-zA-Z0-9]+/g, '') || 'Jakarta'}`;

  return {
    id: createUid('jrn'),
    code,
    slug: slug || code.toLowerCase(),
    name: input.name.trim(),
    ph: input.ph.trim(),
    mediaBookId,
    desk: input.desk.trim(),
    role: input.role.trim() || 'Correspondent',
    city: input.city.trim() || 'Jakarta',
    experience: '4 Tahun',
    thickness: 0.09,
    tags: [deskTag, mediaTag, cityTag],
    portrait: {
      gender: existingCount % 2 === 0 ? 'female' : 'male',
      backdrop: theme.coverBg,
      accent: theme.foil,
      blazer: '#1E1418',
    },
    theme,
    summary: input.summary.trim(),
    pov: input.pov.trim(),
    mediaType: input.mediaType,
    verified: false,
    coverage: input.clipTitle?.trim()
      ? [
          {
            id: createUid('cov'),
            date: formatIdDate(input.clipDate || formatIsoDate()),
            format: 'Portofolio',
            title: input.clipTitle.trim(),
            note: 'Arsip liputan ditambahkan melalui Workspace PressBook.',
          },
        ]
      : [],
  };
}

export interface MatchResult {
  journalist: WorkspaceJournalist;
  score: number;
  matchedTerms: string[];
}

/**
 * Pure deterministic Smart Journalist Matching engine:
 * Filters by optional desk and media house, then ranks journalists by keyword
 * relevance across desk, media, specialization, POV, tags, and coverage titles.
 */
export function scoreJournalistMatches(
  journalists: WorkspaceJournalist[],
  options: { desk: string; media: string; brief: string },
): MatchResult[] {
  const rawTokens = options.brief
    .toLowerCase()
    .split(/[^a-z0-9\u00c0-\u024f]+/i)
    .filter((token) => token.length > 2);
  const tokens = Array.from(new Set(rawTokens));

  const candidates = journalists.filter((j) => {
    const deskOk = options.desk === 'Semua' || j.desk === options.desk;
    const mediaOk = !options.media || j.ph === options.media;
    return deskOk && mediaOk;
  });

  const scored: MatchResult[] = candidates.map((journalist) => {
    const haystack = [
      journalist.name,
      journalist.ph,
      journalist.desk,
      journalist.role,
      journalist.city,
      journalist.summary,
      journalist.pov,
      journalist.tags.join(' '),
      journalist.coverage.map((c) => `${c.title} ${c.note}`).join(' '),
    ]
      .join(' ')
      .toLowerCase();

    const matchedTerms = tokens.filter((t) => haystack.includes(t));
    let score = matchedTerms.length * 2;
    if (options.desk !== 'Semua' && journalist.desk === options.desk) {
      score += 3;
    }
    if (options.media && journalist.ph === options.media) {
      score += 3;
    }
    if (journalist.verified) {
      score += 1;
    }
    return { journalist, score, matchedTerms };
  });

  return scored
    .filter((item) => tokens.length === 0 || item.matchedTerms.length > 0)
    .sort((a, b) => b.score - a.score);
}

export interface CalendarCell {
  isoDate: string | null;
  dayNumber: number | null;
}

/**
 * Builds a Monday-first calendar grid for a given year and 0-indexed month.
 */
export function buildCalendarMonthGrid(
  year: number,
  monthIndex: number,
): CalendarCell[] {
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstDayOffset; i++) {
    cells.push({ isoDate: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      isoDate: `${prefix}${String(day).padStart(2, '0')}`,
      dayNumber: day,
    });
  }
  return cells;
}

/**
 * Allows only safe http/https URLs for external media clipping links.
 */
export function sanitizeHttpUrl(raw: string): string {
  if (!raw || !raw.trim()) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Exports filtered collaboration history to UTF-8 BOM CSV with formula-injection neutralization.
 */
export function formatWorkspaceHistoryCsv(
  items: WorkspaceHistoryItem[],
): string {
  const header = [
    'Kegiatan',
    'Media',
    'Tanggal',
    'Status',
    'Media Clipping',
    'Catatan Evaluasi',
  ];
  const rows = items.map((item) => [
    item.title,
    item.media,
    item.date,
    item.status,
    item.clip,
    item.note,
  ]);
  const escapeCell = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return (
    '\ufeff' +
    [header, ...rows]
      .map((row) => row.map((cell) => escapeCell(String(cell ?? ''))).join(','))
      .join('\r\n')
  );
}

export function buildAgencyMessageTemplate(
  agencyName: string,
  profileName: string,
  journalist?: WorkspaceJournalist,
): string {
  const target = journalist
    ? `${journalist.name} (${journalist.ph})`
    : 'jurnalis pilihan';
  return `Halo Tim ${agencyName}, saya dari ${profileName}. Kami bermaksud mengajukan kerja sama peliputan bersama ${target}. Mohon informasi prosedur serta ketersediaan jadwalnya. Terima kasih.`;
}
