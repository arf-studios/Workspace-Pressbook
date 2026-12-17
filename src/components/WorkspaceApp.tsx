import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  History,
  Home,
  Library,
  List,
  Menu,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { LightPreset, LogbookEntry, StageViewMode } from '../data/dossiers';
import {
  MEDIA_BOOK_TEMPLATES,
  buildMediaLogBooksFromJournalists,
  resolveMediaBookIdForPh,
  type MediaBookId,
} from '../data/mediaLogBooks';
import {
  WORKSPACE_DESKS,
  buildCalendarMonthGrid,
  buildNewWorkspaceJournalist,
  createUid,
  formatIdDate,
  formatIsoDate,
  formatWorkspaceHistoryCsv,
  getGreetingByHour,
  getInitials,
  loadWorkspaceState,
  sanitizeHttpUrl,
  saveWorkspaceState,
  scoreJournalistMatches,
  type AgencySettings,
  type EventStatus,
  type MatchResult,
  type RequestStatus,
  type WorkspaceJournalist,
  type WorkspaceState,
  type WorkspaceTabId,
} from '../lib/workspace';
import { BookStage3D } from './BookStage3D';
import { MediaBookshelfGrid } from './MediaBookshelfGrid';
import {
  WorkspaceModals,
  statusBadgeClass,
  type WorkspaceModalState,
} from './WorkspaceModals';

interface WorkspaceAppProps {
  initialTab?: WorkspaceTabId;
  lightPreset: LightPreset;
  reducedMotion: boolean;
  onCycleLight: () => void;
  onNotify: (message: string) => void;
}

const WORKSPACE_NAV: readonly {
  id: WorkspaceTabId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'schedule', label: 'Jadwal', icon: Calendar },
  { id: 'catalog', label: 'Katalog Media', icon: BookOpen },
  { id: 'matching', label: 'Smart Matching', icon: Compass },
  { id: 'connect', label: 'PressConnect', icon: Send },
  { id: 'favorites', label: 'Favorit', icon: Star },
  { id: 'history', label: 'Riwayat', icon: History },
  { id: 'agency', label: 'Agensi (TMC)', icon: Briefcase },
];

const LIGHT_LABELS: Record<LightPreset, string> = {
  daylight: 'Siang',
  warm: 'Hangat',
  dusk: 'Senja',
};

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function WorkspaceApp({
  initialTab = 'home',
  lightPreset,
  reducedMotion,
  onCycleLight,
  onNotify,
}: WorkspaceAppProps) {
  const [state, setState] = useState<WorkspaceState>(loadWorkspaceState);
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>(initialTab);
  const [hoveredTab, setHoveredTab] = useState<WorkspaceTabId | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [modal, setModal] = useState<WorkspaceModalState>({ type: 'closed' });

  // Home quick search
  const [homeQuery, setHomeQuery] = useState('');

  // Catalog & 3D Media Log Book stage state
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogDesk, setCatalogDesk] = useState<string>('Semua');
  const [catalogView, setCatalogView] = useState<
    'bookshelf' | 'carousel3d' | 'list'
  >('bookshelf');
  const [selectedBookId, setSelectedBookId] =
    useState<MediaBookId>('kompas-tv');
  const [stageMode, setStageMode] = useState<StageViewMode>('featured');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [pageTurnNonce, setPageTurnNonce] = useState<number>(0);
  const [showPovCard, setShowPovCard] = useState<boolean>(false);
  const [showJournalistList, setShowJournalistList] = useState<boolean>(false);

  // Schedule state
  const todayIso = useMemo(() => formatIsoDate(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => new Date());
  const [agendaFilter, setAgendaFilter] = useState<string>('Semua');

  // Smart Matching state
  const [matchDesk, setMatchDesk] = useState<string>('Semua');
  const [matchMedia, setMatchMedia] = useState<string>('');
  const [matchBrief, setMatchBrief] = useState<string>('');
  const [matchResults, setMatchResults] = useState<MatchResult[] | null>(null);

  // History state
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<string>('Semua');

  // Persist workspace state to localStorage
  useEffect(() => {
    saveWorkspaceState(state);
  }, [state]);

  // Close mobile side drawer on Escape key
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen]);

  const greeting = useMemo(() => getGreetingByHour(), []);
  const uniqueMediaHouses = useMemo(
    () => Array.from(new Set(state.journalists.map((j) => j.ph))),
    [state.journalists],
  );

  // Convert workspace events to LogbookEntry format so 3D book inner pages reflect live workspace agendas
  const liveBookLogbook = useMemo<LogbookEntry[]>(
    () =>
      state.events.map((ev) => {
        const j = state.journalists.find((item) => item.id === ev.jid);
        return {
          id: ev.id,
          title: ev.title,
          org: state.profile,
          dossierId: ev.jid,
          target: j ? `${j.name} (${j.ph})` : 'Media Terkait',
          location: ev.place,
          date: ev.date,
          time: ev.time,
          status:
            ev.status === 'Terlaksana'
              ? 'Selesai'
              : ev.status === 'Terkonfirmasi'
                ? 'Terjadwal'
                : 'Ditindaklanjuti',
          brief: ev.note,
          createdAt: ev.date,
        };
      }),
    [state.events, state.journalists, state.profile],
  );

  const filteredJournalists = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return state.journalists.filter((j) => {
      const bookMeta = MEDIA_BOOK_TEMPLATES.find(
        (tpl) => tpl.id === j.mediaBookId,
      );
      const deskMatch =
        catalogDesk === 'Semua' ||
        j.desk === catalogDesk ||
        j.mediaType === catalogDesk ||
        bookMeta?.mediaCategory === catalogDesk;
      if (!deskMatch) return false;
      if (!q) return true;
      return [
        j.name,
        j.ph,
        j.desk,
        j.role,
        j.city,
        j.summary,
        j.pov,
        bookMeta?.focus || '',
        bookMeta?.mediaCategory || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [state.journalists, catalogQuery, catalogDesk]);

  const allMediaBooks = useMemo(
    () => buildMediaLogBooksFromJournalists(state.journalists),
    [state.journalists],
  );

  const isCatalogFiltered =
    catalogQuery.trim().length > 0 || catalogDesk !== 'Semua';

  const catalogMediaBooks = useMemo(
    () =>
      isCatalogFiltered
        ? buildMediaLogBooksFromJournalists(filteredJournalists)
        : allMediaBooks,
    [isCatalogFiltered, filteredJournalists, allMediaBooks],
  );

  const catalogVisibleBooks = useMemo(
    () => catalogMediaBooks.filter((b) => b.journalists.length > 0),
    [catalogMediaBooks],
  );

  const catalogFilteredBookIds = useMemo(
    () => catalogVisibleBooks.map((b) => b.id),
    [catalogVisibleBooks],
  );

  const activeHomeBook = useMemo(
    () =>
      allMediaBooks.find((b) => b.id === selectedBookId) || allMediaBooks[0],
    [allMediaBooks, selectedBookId],
  );

  const activeCatalogBook = useMemo(
    () =>
      catalogMediaBooks.find(
        (b) => b.id === selectedBookId && b.journalists.length > 0,
      ) ||
      catalogMediaBooks.find((b) => b.journalists.length > 0) ||
      allMediaBooks[0],
    [catalogMediaBooks, selectedBookId, allMediaBooks],
  );

  const activeBook =
    activeTab === 'catalog' ? activeCatalogBook : activeHomeBook;

  const activeBookIndex = Math.max(
    0,
    allMediaBooks.findIndex((b) => b.id === activeHomeBook.id),
  );

  const activeCatalogBookIndex = Math.max(
    0,
    catalogVisibleBooks.findIndex((b) => b.id === activeCatalogBook.id),
  );

  const safePageIndex = Math.max(
    0,
    Math.min(pageIndex, Math.max(0, activeBook.journalists.length - 1)),
  );

  const activeJournalist = useMemo<WorkspaceJournalist>(() => {
    const pageItem = activeBook.journalists[safePageIndex];
    if (pageItem) {
      const matched = state.journalists.find((j) => j.id === pageItem.id);
      if (matched) return matched;
    }
    return state.journalists[0];
  }, [activeBook, safePageIndex, state.journalists]);

  // Keep selectedBookId synced when catalog filters hide the current book
  useEffect(() => {
    if (activeTab !== 'catalog') return;
    if (
      catalogFilteredBookIds.length > 0 &&
      !catalogFilteredBookIds.includes(selectedBookId)
    ) {
      setSelectedBookId(catalogFilteredBookIds[0]);
      setPageIndex(0);
    }
  }, [activeTab, catalogFilteredBookIds, selectedBookId]);

  const upcomingEvents = useMemo(
    () =>
      state.events
        .filter(
          (e) =>
            e.date >= todayIso &&
            e.status !== 'Dibatalkan' &&
            e.status !== 'Terlaksana',
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.events, todayIso],
  );

  const pendingRequestCount = useMemo(
    () => state.requests.filter((r) => r.status === 'Menunggu agensi').length,
    [state.requests],
  );

  const favoriteJournalists = useMemo(
    () => state.journalists.filter((j) => state.favs.includes(j.id)),
    [state.journalists, state.favs],
  );

  // Actions
  const handleSelectTab = useCallback((tab: WorkspaceTabId) => {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
    if (tab !== 'catalog') {
      setStageMode('featured');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenMediaBook = useCallback(
    (bookId: MediaBookId, journalistIdx = 0) => {
      setSelectedBookId(bookId);
      setPageIndex(journalistIdx);
      setCatalogView((prev) => (prev === 'list' ? 'bookshelf' : prev));
      setStageMode('reader');
      setActiveTab('catalog');
      setMobileDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleOpenJournalistBook = useCallback(
    (journalistId: string) => {
      const target = state.journalists.find((j) => j.id === journalistId);
      const bookId: MediaBookId = target
        ? target.mediaBookId || resolveMediaBookIdForPh(target.ph)
        : 'kompas-tv';
      const targetBook = allMediaBooks.find((b) => b.id === bookId);
      const idx = targetBook
        ? Math.max(
            0,
            targetBook.journalists.findIndex((j) => j.id === journalistId),
          )
        : 0;
      setCatalogQuery('');
      setCatalogDesk('Semua');
      handleOpenMediaBook(bookId, idx);
    },
    [state.journalists, allMediaBooks, handleOpenMediaBook],
  );

  const handleStepBook = useCallback(
    (delta: number) => {
      const pool =
        activeTab === 'catalog'
          ? catalogMediaBooks.filter((b) => b.journalists.length > 0)
          : allMediaBooks;
      if (pool.length === 0) return;
      const currentIdx = Math.max(
        0,
        pool.findIndex((b) => b.id === selectedBookId),
      );
      const nextIdx = (currentIdx + delta + pool.length) % pool.length;
      setSelectedBookId(pool[nextIdx].id);
      setPageIndex(0);
    },
    [activeTab, catalogMediaBooks, allMediaBooks, selectedBookId],
  );

  const handleTurnPage = useCallback(
    (delta: number) => {
      const maxIndex = Math.max(0, activeBook.journalists.length - 1);
      setPageIndex((prev) => {
        const next = prev + delta;
        if (next < 0 || next > maxIndex) return prev;
        setPageTurnNonce((n) => n + 1);
        return next;
      });
    },
    [activeBook.journalists.length],
  );

  const handleJumpToJournalistPage = useCallback(
    (targetIdx: number) => {
      const maxIndex = Math.max(0, activeBook.journalists.length - 1);
      const clamped = Math.max(0, Math.min(targetIdx, maxIndex));
      setPageIndex((prev) => {
        if (prev !== clamped) {
          setPageTurnNonce((n) => n + 1);
        }
        return clamped;
      });
    },
    [activeBook.journalists.length],
  );

  const handleToggleFavorite = useCallback(
    (id: string) => {
      setState((prev) => {
        const exists = prev.favs.includes(id);
        const favs = exists
          ? prev.favs.filter((f) => f !== id)
          : [...prev.favs, id];
        onNotify(
          exists
            ? 'Jurnalis dihapus dari daftar favorit.'
            : 'Jurnalis disimpan ke daftar favorit.',
        );
        return { ...prev, favs };
      });
    },
    [onNotify],
  );

  const handleSubmitRequest = useCallback(
    (data: {
      jid: string;
      title: string;
      type: string;
      org: string;
      brief: string;
    }) => {
      setState((prev) => ({
        ...prev,
        requests: [
          ...prev.requests,
          {
            ...data,
            id: createUid('req'),
            date: formatIsoDate(),
            status: 'Menunggu agensi',
          },
        ],
      }));
      setModal({ type: 'closed' });
      setActiveTab('connect');
      onNotify('Pengajuan PressConnect berhasil dikirim ke meja Agensi TMC.');
    },
    [onNotify],
  );

  const handleReviewRequest = useCallback(
    (id: string, status: RequestStatus) => {
      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === id ? { ...r, status } : r,
        ),
      }));
      onNotify(`Status pengajuan diperbarui: ${status}.`);
    },
    [onNotify],
  );

  const handleSubmitEvent = useCallback(
    (data: {
      id?: string;
      rid?: string;
      jid: string;
      title: string;
      date: string;
      time: string;
      type: string;
      place: string;
      note: string;
    }) => {
      setState((prev) => {
        const existing = data.id
          ? prev.events.find((e) => e.id === data.id)
          : undefined;
        const nextEvent = {
          id: existing?.id || createUid('evt'),
          rid: data.rid || existing?.rid,
          jid: data.jid,
          title: data.title,
          date: data.date,
          time: data.time,
          type: data.type,
          place: data.place,
          note: data.note,
          status: (existing?.status || 'Menunggu konfirmasi') as EventStatus,
        };
        const others = prev.events.filter((e) => e.id !== nextEvent.id);
        return { ...prev, events: [...others, nextEvent] };
      });
      setSelectedDate(data.date);
      setCalendarMonth(new Date(`${data.date}T12:00:00`));
      setModal({ type: 'closed' });
      setActiveTab('schedule');
      onNotify('Jadwal Presscon tersimpan. Menunggu konfirmasi Agensi TMC.');
    },
    [onNotify],
  );

  const handleChangeEventStatus = useCallback(
    (eventId: string, status: EventStatus) => {
      setState((prev) => {
        const target = prev.events.find((e) => e.id === eventId);
        if (!target) return prev;
        const nextEvents = prev.events.map((e) =>
          e.id === eventId ? { ...e, status } : e,
        );
        let nextHistory = prev.history;
        if (
          status === 'Dibatalkan' &&
          !prev.history.some((h) => h.eventId === eventId)
        ) {
          const j = prev.journalists.find((item) => item.id === target.jid);
          nextHistory = [
            ...prev.history,
            {
              id: createUid('hist'),
              eventId,
              title: target.title,
              media: j ? j.ph : 'Media Terkait',
              date: target.date,
              status: 'Dibatalkan',
              clip: '',
              note: 'Kegiatan dibatalkan melalui jadwal workspace.',
            },
          ];
        }
        return { ...prev, events: nextEvents, history: nextHistory };
      });
      setModal({ type: 'closed' });
      onNotify(`Status agenda diperbarui: ${status}.`);
    },
    [onNotify],
  );

  const handleSubmitEvaluation = useCallback(
    (eventId: string, data: { clip: string; note: string }) => {
      setState((prev) => {
        const target = prev.events.find((e) => e.id === eventId);
        if (!target) return prev;
        const j = prev.journalists.find((item) => item.id === target.jid);
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === eventId ? { ...e, status: 'Terlaksana' } : e,
          ),
          history: [
            ...prev.history,
            {
              id: createUid('hist'),
              eventId,
              title: target.title,
              media: j ? j.ph : 'Media Terkait',
              date: target.date,
              status: 'Terlaksana',
              clip: data.clip,
              note: data.note,
            },
          ],
        };
      });
      setModal({ type: 'closed' });
      setActiveTab('history');
      onNotify('Evaluasi & media clipping disimpan ke Riwayat Kerja Sama.');
    },
    [onNotify],
  );

  const handleSubmitJournalist = useCallback(
    (
      id: string | undefined,
      data: {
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
    ) => {
      setState((prev) => {
        if (id) {
          return {
            ...prev,
            journalists: prev.journalists.map((j) => {
              if (j.id !== id) return j;
              const nextCoverage = data.clipTitle
                ? [
                    {
                      id: createUid('cov'),
                      date: formatIdDate(data.clipDate || formatIsoDate()),
                      format: 'Portofolio',
                      title: data.clipTitle,
                      note: 'Arsip liputan ditambahkan melalui Workspace.',
                    },
                    ...j.coverage,
                  ]
                : j.coverage;
              return {
                ...j,
                mediaBookId: resolveMediaBookIdForPh(data.ph),
                name: data.name,
                ph: data.ph,
                desk: data.desk,
                role: data.role,
                city: data.city,
                summary: data.summary,
                pov: data.pov,
                mediaType: data.mediaType,
                coverage: nextCoverage,
              };
            }),
          };
        }
        const created = buildNewWorkspaceJournalist(
          prev.journalists.length,
          data,
        );
        setSelectedBookId(created.mediaBookId);
        return {
          ...prev,
          journalists: [...prev.journalists, created],
        };
      });
      setModal({ type: 'closed' });
      onNotify(
        id
          ? 'Profil jurnalis pada Log Book Media berhasil diperbarui.'
          : 'Jurnalis baru berhasil ditambahkan ke Log Book Media.',
      );
    },
    [onNotify],
  );

  const handleToggleVerify = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        journalists: prev.journalists.map((j) =>
          j.id === id ? { ...j, verified: !j.verified } : j,
        ),
      }));
      onNotify('Status verifikasi TMC diperbarui.');
    },
    [onNotify],
  );

  const handleSubmitNote = useCallback(
    (text: string) => {
      setState((prev) => ({
        ...prev,
        notes: [{ id: createUid('note'), text, done: false }, ...prev.notes],
      }));
      setModal({ type: 'closed' });
      onNotify('Catatan kerja berhasil ditambahkan.');
    },
    [onNotify],
  );

  const handleToggleNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, done: !n.done } : n)),
    }));
  }, []);

  const handleRemoveNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const handleSaveAgency = useCallback(
    (agency: AgencySettings) => {
      setState((prev) => ({ ...prev, agency }));
      setModal({ type: 'closed' });
      onNotify('Kontak agensi resmi berhasil disimpan.');
    },
    [onNotify],
  );

  const handleSaveProfile = useCallback(
    (profile: string) => {
      setState((prev) => ({ ...prev, profile }));
      setModal({ type: 'closed' });
      onNotify('Profil workspace diperbarui.');
    },
    [onNotify],
  );

  const handleHomeSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCatalogQuery(homeQuery);
    setCatalogDesk('Semua');
    setCatalogView('list');
    setActiveTab('catalog');
  };

  const handleRunSmartMatch = (e: FormEvent) => {
    e.preventDefault();
    const results = scoreJournalistMatches(state.journalists, {
      desk: matchDesk,
      media: matchMedia,
      brief: matchBrief,
    });
    setMatchResults(results);
  };

  const handleExportHistory = () => {
    const filtered = state.history.filter(
      (h) =>
        (historyFilter === 'Semua' || h.status === historyFilter) &&
        [h.title, h.media, h.note]
          .join(' ')
          .toLowerCase()
          .includes(historyQuery.trim().toLowerCase()),
    );
    const csv = formatWorkspaceHistoryCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PressBook-Riwayat-Kerja-Sama.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Laporan Riwayat Kerja Sama (CSV) berhasil diekspor.');
  };

  const navCapsuleSpring = reducedMotion
    ? { duration: 0.06 }
    : { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.7 };

  const activeNavMeta =
    WORKSPACE_NAV.find((n) => n.id === activeTab) || WORKSPACE_NAV[0];

  // Calendar computed cells
  const calendarCells = useMemo(
    () =>
      buildCalendarMonthGrid(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
      ),
    [calendarMonth],
  );

  const filteredEvents = useMemo(
    () =>
      state.events.filter(
        (e) => agendaFilter === 'Semua' || e.status === agendaFilter,
      ),
    [state.events, agendaFilter],
  );

  const selectedDateEvents = useMemo(
    () => filteredEvents.filter((e) => e.date === selectedDate),
    [filteredEvents, selectedDate],
  );

  const filteredHistory = useMemo(
    () =>
      state.history
        .filter(
          (h) =>
            (historyFilter === 'Semua' || h.status === historyFilter) &&
            [h.title, h.media, h.note]
              .join(' ')
              .toLowerCase()
              .includes(historyQuery.trim().toLowerCase()),
        )
        .slice()
        .reverse(),
    [state.history, historyFilter, historyQuery],
  );

  return (
    <div
      data-testid="workspace-app"
      className="min-h-screen bg-obsidian-dots text-[#F5EFE6] flex flex-col lg:flex-row"
    >
      {/* =====================================================================
          DESKTOP LEFT SIDEBAR — TAMARIND FROSTED GLASS + ADAPTIVE CAPSULES
          ===================================================================== */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#1F080C]/92 backdrop-blur-2xl border-r border-[#C6B39A]/14 px-5 py-6 justify-between z-20">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-1">
            <div className="ios-glass-icon w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-lg text-[#E4D4BE] shrink-0">
              PB
            </div>
            <div className="min-w-0">
              <p className="font-modern font-bold text-lg tracking-[-0.03em] text-[#F5EFE6] leading-none">
                PressBook
              </p>
              <p className="font-mono-ui text-[9px] uppercase tracking-[0.14em] text-[#B09D87] mt-1 truncate">
                Know The Press.
              </p>
            </div>
          </div>

          {/* Navigation Group */}
          <div>
            <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#9A8570] px-3 mb-2.5">
              Workspace
            </p>
            <LayoutGroup id="workspace-sidebar-nav">
              <nav
                aria-label="Navigasi workspace"
                onMouseLeave={() => setHoveredTab(null)}
                className="flex flex-col gap-1"
              >
                {WORKSPACE_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const isHovered = hoveredTab === item.id;
                  const badgeCount =
                    item.id === 'connect' && pendingRequestCount > 0
                      ? pendingRequestCount
                      : item.id === 'favorites' && state.favs.length > 0
                        ? state.favs.length
                        : null;

                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      data-testid={`ws-nav-${item.id}`}
                      data-active={isActive ? 'true' : 'false'}
                      onClick={() => handleSelectTab(item.id)}
                      onMouseEnter={() => setHoveredTab(item.id)}
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                      className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-full text-xs font-modern font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[#F5EFE6]'
                          : isHovered
                            ? 'text-[#E4D4BE]'
                            : 'text-[#C6B39A]/80'
                      }`}
                    >
                      {isHovered && !isActive && (
                        <motion.span
                          layoutId="ws-nav-hover"
                          transition={navCapsuleSpring}
                          className="pb-nav-capsule-hover absolute inset-0 rounded-full pointer-events-none"
                          aria-hidden="true"
                        />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="ws-nav-active"
                          transition={navCapsuleSpring}
                          className="pb-nav-capsule-active absolute inset-0 rounded-full pointer-events-none"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#E4D4BE]' : 'text-[#B09D87]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount !== null && (
                        <span className="relative z-10 font-mono-ui text-[10px] px-2 py-0.5 rounded-full bg-[#280B0F]/70 border border-[#C6B39A]/25 text-[#E4D4BE]">
                          {badgeCount}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </nav>
            </LayoutGroup>
          </div>
        </div>

        {/* Sidebar Footer: Agency Badge */}
        <div className="pt-4">
          <div className="rounded-2xl border border-[#C6B39A]/16 bg-[#2C0E13]/75 p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#8D3A3C]/55 border border-[#C6B39A]/35 flex items-center justify-center font-modern font-bold text-xs text-[#F5EFE6] shrink-0">
              T
            </div>
            <div className="min-w-0">
              <p className="font-modern font-semibold text-xs text-[#F5EFE6] truncate">
                {state.agency.name}
              </p>
              <p className="font-mono-ui text-[10px] text-[#B09D87] truncate">
                Agency Liaison Desk
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          MOBILE LEFT SIDE DRAWER NAVIGATION (< lg) — CLEAN FROSTED GLASS
          ===================================================================== */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              key="ws-mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.08 : 0.22 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#120407]/72 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.aside
              key="ws-mobile-drawer"
              data-testid="ws-mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi samping workspace"
              initial={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={
                reducedMotion
                  ? { duration: 0.08 }
                  : { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 }
              }
              className="relative z-10 flex flex-col justify-between w-[276px] max-w-[82vw] h-full bg-[#1F080C]/95 backdrop-blur-2xl border-r border-[#C6B39A]/18 px-5 py-6 shadow-[20px_0_60px_rgba(0,0,0,0.65)]"
            >
              <div className="space-y-6 overflow-y-auto no-scrollbar">
                {/* Drawer Brand + Close */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="ios-glass-icon w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-base text-[#E4D4BE] shrink-0">
                      PB
                    </div>
                    <div className="min-w-0">
                      <p className="font-modern font-bold text-base tracking-[-0.03em] text-[#F5EFE6] leading-none">
                        PressBook
                      </p>
                      <p className="font-mono-ui text-[9px] uppercase tracking-[0.14em] text-[#B09D87] mt-1 truncate">
                        Know The Press.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="ws-mobile-drawer-close"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Tutup menu navigasi"
                    className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Drawer Nav Items */}
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#9A8570] px-3 mb-2.5">
                    Workspace
                  </p>
                  <nav
                    aria-label="Navigasi workspace seluler"
                    className="flex flex-col gap-1"
                  >
                    {WORKSPACE_NAV.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      const badgeCount =
                        item.id === 'connect' && pendingRequestCount > 0
                          ? pendingRequestCount
                          : item.id === 'favorites' && state.favs.length > 0
                            ? state.favs.length
                            : null;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid={`ws-mobile-nav-${item.id}`}
                          data-active={isActive ? 'true' : 'false'}
                          onClick={() => handleSelectTab(item.id)}
                          className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-full text-xs font-modern font-medium transition-colors cursor-pointer ${
                            isActive
                              ? 'pb-nav-capsule-active text-[#F5EFE6]'
                              : 'text-[#C6B39A]/85 hover:text-[#F5EFE6] hover:bg-[#3B1319]/60'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-[#E4D4BE]' : 'text-[#B09D87]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {badgeCount !== null && (
                            <span className="font-mono-ui text-[10px] px-2 py-0.5 rounded-full bg-[#280B0F]/70 border border-[#C6B39A]/25 text-[#E4D4BE]">
                              {badgeCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>

              {/* Drawer Footer: Agency Badge */}
              <div className="pt-4 border-t border-[#C6B39A]/12">
                <div className="rounded-2xl border border-[#C6B39A]/16 bg-[#2C0E13]/75 p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#8D3A3C]/55 border border-[#C6B39A]/35 flex items-center justify-center font-modern font-bold text-xs text-[#F5EFE6] shrink-0">
                    T
                  </div>
                  <div className="min-w-0">
                    <p className="font-modern font-semibold text-xs text-[#F5EFE6] truncate">
                      {state.agency.name}
                    </p>
                    <p className="font-mono-ui text-[10px] text-[#B09D87] truncate">
                      Agency Liaison Desk
                    </p>
                  </div>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          MAIN WORKSPACE COLUMN (TOPBAR + ACTIVE VIEW)
          ===================================================================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Frosted Topbar */}
        <header className="sticky top-0 z-30 bg-[#22090D]/86 backdrop-blur-2xl border-b border-[#C6B39A]/14 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              data-testid="ws-mobile-drawer-btn"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi samping"
              aria-expanded={mobileDrawerOpen}
              className="lg:hidden pb-btn-secondary w-10 h-10 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="lg:hidden flex items-center gap-2 min-w-0">
              <span className="font-modern font-bold text-base tracking-[-0.03em] text-[#F5EFE6] whitespace-nowrap">
                PressBook
              </span>
              <span className="hidden sm:inline text-[#7B694E]">/</span>
              <span className="hidden sm:inline font-mono-ui text-[11px] text-[#E4D4BE] truncate">
                {activeNavMeta.label}
              </span>
            </div>
            <span className="hidden lg:inline-flex items-center gap-2 font-mono-ui text-xs text-[#B09D87]">
              <span>Workspace</span>
              <span className="text-[#7B694E]">/</span>
              <span className="text-[#E4D4BE]">{activeNavMeta.label}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setModal({ type: 'event-form' })}
              data-testid="ws-topbar-schedule"
              className="pb-btn-primary inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full font-modern text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Jadwalkan Presscon</span>
              <span className="sm:hidden">Jadwalkan</span>
            </button>

            <button
              type="button"
              onClick={() => setModal({ type: 'profile-settings' })}
              data-testid="ws-profile-btn"
              title="Pengaturan profil workspace"
              className="pb-btn-secondary inline-flex items-center gap-2 pl-1.5 pr-1.5 sm:pr-3 py-1.5 rounded-full cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-[#C6B39A]/22 border border-[#C6B39A]/40 inline-flex items-center justify-center font-modern font-bold text-[11px] text-[#F5EFE6]">
                {getInitials(state.profile)}
              </span>
              <span className="hidden sm:inline font-modern text-xs font-medium text-[#F5EFE6] max-w-[130px] truncate">
                {state.profile}
              </span>
            </button>
          </div>
        </header>

        {/* ===================================================================
            ACTIVE VIEW CONTENT
            =================================================================== */}
        <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-8 py-6 sm:py-8 space-y-7">
          {/* -----------------------------------------------------------------
              1. BERANDA (HOME DASHBOARD + 3D BOOKSHELF RECOMMENDATIONS)
              ----------------------------------------------------------------- */}
          {activeTab === 'home' && (
            <div data-testid="ws-view-home" className="space-y-7">
              {/* Hero Welcome Banner */}
              <section className="ios-glass-card-featured rounded-[28px] p-6 sm:p-8 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 -bottom-10 font-display italic text-[140px] leading-none text-[#C6B39A]/[0.06] select-none"
                >
                  PB
                </div>
                <div className="relative z-10 max-w-2xl">
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-[#E4D4BE]">
                    YOUR MEDIA RELATIONS WORKSPACE
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-2">
                    Halo, {greeting},{' '}
                    <span className="bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#AA9377] bg-clip-text text-transparent">
                      {state.profile}.
                    </span>
                  </h1>
                  <p className="text-sm sm:text-[15px] text-[#D4C6B5] mt-2.5 leading-relaxed">
                    Kelola direktori buku jurnalis 3D, pengajuan PressConnect,
                    jadwal konferensi pers, hingga evaluasi liputan dalam satu
                    ruang kerja terpadu.
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'event-form' })}
                    className="pb-btn-primary inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                    <span>+ Jadwalkan Presscon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('matching')}
                    className="pb-btn-secondary inline-flex items-center gap-2 px-4 py-3 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles
                      className="w-3.5 h-3.5 text-[#C6B39A]"
                      aria-hidden="true"
                    />
                    <span>Smart Matching</span>
                  </button>
                </div>
              </section>

              {/* Global Quick Search */}
              <form
                onSubmit={handleHomeSearchSubmit}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#C6B39A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={homeQuery}
                    onChange={(e) => setHomeQuery(e.target.value)}
                    placeholder="Cari jurnalis, media, PH, atau bidang liputan..."
                    className="w-full rounded-full border border-[#C6B39A]/24 bg-[#3B1319]/60 backdrop-blur-xl pl-11 pr-4 py-3 text-sm text-[#F5EFE6] placeholder:text-[#A99682] focus:border-[#E4D4BE] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="pb-btn-primary px-6 py-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Cari Direktori →
                </button>
              </form>

              {/* 3 Executive Summary KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <article className="ios-glass-card rounded-[24px] p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        Agenda Mendatang
                      </p>
                      <span className="ios-glass-icon w-9 h-9 rounded-xl inline-flex items-center justify-center">
                        <Calendar
                          className="w-4 h-4 text-[#E4D4BE]"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <p className="font-display italic text-4xl text-[#F5EFE6] mt-3">
                      {upcomingEvents.length}
                    </p>
                    <p className="text-xs text-[#D4C6B5] mt-1.5 line-clamp-2">
                      {upcomingEvents[0]
                        ? `${upcomingEvents[0].title} · ${formatIdDate(upcomingEvents[0].date)}`
                        : 'Belum ada agenda mendatang.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('schedule')}
                    className="inline-flex items-center gap-1.5 font-modern text-xs font-semibold text-[#E4D4BE] hover:text-[#F5EFE6] cursor-pointer w-fit"
                  >
                    <span>Lihat Jadwal</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </article>

                <article className="ios-glass-card rounded-[24px] p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        Pengajuan Aktif
                      </p>
                      <span className="ios-glass-icon w-9 h-9 rounded-xl inline-flex items-center justify-center">
                        <Send
                          className="w-4 h-4 text-[#E4D4BE]"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <p className="font-display italic text-4xl text-[#F5EFE6] mt-3">
                      {pendingRequestCount}
                    </p>
                    <p className="text-xs text-[#D4C6B5] mt-1.5">
                      Menunggu peninjauan meja liaison {state.agency.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('connect')}
                    className="inline-flex items-center gap-1.5 font-modern text-xs font-semibold text-[#E4D4BE] hover:text-[#F5EFE6] cursor-pointer w-fit"
                  >
                    <span>Lihat PressConnect</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </article>

                <article className="ios-glass-card rounded-[24px] p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        Jurnalis Favorit
                      </p>
                      <span className="ios-glass-icon w-9 h-9 rounded-xl inline-flex items-center justify-center">
                        <Star
                          className="w-4 h-4 text-[#E4D4BE]"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <p className="font-display italic text-4xl text-[#F5EFE6] mt-3">
                      {favoriteJournalists.length}
                    </p>
                    <p className="text-xs text-[#D4C6B5] mt-1.5 truncate">
                      {favoriteJournalists.length > 0
                        ? favoriteJournalists
                            .slice(0, 2)
                            .map((j) => `${j.name} (${j.ph})`)
                            .join(' · ')
                        : 'Simpan jurnalis prioritas untuk akses cepat.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('favorites')}
                    className="inline-flex items-center gap-1.5 font-modern text-xs font-semibold text-[#E4D4BE] hover:text-[#F5EFE6] cursor-pointer w-fit"
                  >
                    <span>Buka Favorit</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </article>
              </div>

              {/* Rekomendasi Media — Horizontal Left-Right 3D Media Log Books Carousel */}
              <section className="ios-glass-card rounded-[28px] p-6 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                      LOG BOOK MEDIA · {allMediaBooks.length} MEDIA UTAMA ·{' '}
                      {state.journalists.length} JURNALIS
                    </p>
                    <h2 className="font-modern font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-[#F5EFE6] mt-1">
                      Rekomendasi Media
                    </h2>
                    <p className="text-xs sm:text-sm text-[#D4C6B5] mt-1">
                      Geser buku ke kanan atau kiri untuk menjelajahi 16 Log
                      Book Media — masing-masing memuat 5 jurnalis terkurasi
                      beserta fokus dan riwayat liputannya.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCatalogView('bookshelf');
                      setStageMode('featured');
                      handleSelectTab('catalog');
                    }}
                    className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium cursor-pointer"
                  >
                    <span>Lihat Rak 16 Media</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="relative mt-4 h-[370px] sm:h-[430px] w-full">
                  <div
                    className="absolute inset-0 stage-warm-glow pointer-events-none"
                    aria-hidden="true"
                  />
                  <BookStage3D
                    mediaBooks={allMediaBooks}
                    filteredIds={allMediaBooks.map((b) => b.id)}
                    selectedId={activeHomeBook.id}
                    viewMode={stageMode === 'reader' ? 'featured' : stageMode}
                    pageIndex={0}
                    lightPreset={lightPreset}
                    reducedMotion={reducedMotion}
                    pageTurnNonce={pageTurnNonce}
                    logbookEntries={liveBookLogbook}
                    onSelectFromShelf={(id) => {
                      setSelectedBookId(id as MediaBookId);
                      setPageIndex(0);
                    }}
                    onOpenSelected={() =>
                      handleOpenMediaBook(activeHomeBook.id, 0)
                    }
                    onTurnPage={handleTurnPage}
                    onStepSelection={handleStepBook}
                  />
                </div>

                {/* Minimal Horizontal Arrow Navigation + Direct Open Log Book Media */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      data-testid="ws-home-prev-book"
                      onClick={() => handleStepBook(-1)}
                      aria-label="Log book media sebelumnya"
                      className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="px-1.5 font-mono-ui text-xs text-[#C9BAA7] flex items-center gap-2">
                      <span
                        data-testid="ws-home-book-counter"
                        className="text-[#E4D4BE]"
                      >
                        {String(activeBookIndex + 1).padStart(2, '0')} /{' '}
                        {String(allMediaBooks.length).padStart(2, '0')}
                      </span>
                      <span className="text-[#7B694E]">·</span>
                      <span
                        data-testid="ws-home-book-name"
                        className="font-modern font-semibold text-sm text-[#F5EFE6]"
                      >
                        {activeHomeBook.name}
                      </span>
                      <span className="hidden sm:inline text-[#B09D87]">
                        — {activeHomeBook.journalists.length} Jurnalis (
                        {activeHomeBook.mediaCategory})
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="ws-home-next-book"
                      onClick={() => handleStepBook(1)}
                      aria-label="Log book media berikutnya"
                      className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenMediaBook(activeHomeBook.id, 0)}
                      data-testid="ws-home-open-book"
                      className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Buka Log Book Media</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStageMode((prev) =>
                          prev === 'shelf' ? 'featured' : 'shelf',
                        )
                      }
                      className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                    >
                      <ArrowLeftRight
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                      <span>
                        {stageMode === 'shelf'
                          ? 'Mode Geser 3D'
                          : 'Deret Rak 3D'}
                      </span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Bottom 2-Column Split: Catatan Kerja & Agenda Berikutnya */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="ios-glass-card rounded-[24px] p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        WORK NOTES
                      </p>
                      <h2 className="font-modern font-bold text-xl text-[#F5EFE6] mt-0.5">
                        Catatan Kerja
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'note-form' })}
                      className="pb-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  {state.notes.length === 0 ? (
                    <p className="text-sm text-[#B09D87] py-6 text-center">
                      Belum ada catatan kerja.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#C6B39A]/14">
                      {state.notes.map((note) => (
                        <li
                          key={note.id}
                          className="py-3 flex items-start justify-between gap-3"
                        >
                          <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={note.done}
                              onChange={() => handleToggleNote(note.id)}
                              className="mt-1 accent-[#C6B39A] cursor-pointer"
                            />
                            <span
                              className={`text-sm leading-relaxed ${
                                note.done
                                  ? 'line-through text-[#8E7B68]'
                                  : 'text-[#EAE0D2]'
                              }`}
                            >
                              {note.text}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveNote(note.id)}
                            aria-label="Hapus catatan"
                            className="text-[#9A8570] hover:text-[#F8CFD0] p-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="ios-glass-card rounded-[24px] p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        UPCOMING PRESSCON
                      </p>
                      <h2 className="font-modern font-bold text-xl text-[#F5EFE6] mt-0.5">
                        Agenda Berikutnya
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('schedule')}
                      className="pb-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                    >
                      Semua Jadwal
                    </button>
                  </div>

                  {upcomingEvents.length === 0 ? (
                    <p className="text-sm text-[#B09D87] py-6 text-center">
                      Belum ada agenda terjadwal. Klik &ldquo;Jadwalkan
                      Presscon&rdquo; untuk memulai.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#C6B39A]/14">
                      {upcomingEvents.slice(0, 4).map((ev) => (
                        <li
                          key={ev.id}
                          className="py-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-modern font-semibold text-sm text-[#F5EFE6] truncate">
                              {ev.title}
                            </p>
                            <p className="font-mono-ui text-[11px] text-[#B09D87] mt-0.5">
                              {formatIdDate(ev.date)} · {ev.time} WIB ·{' '}
                              {ev.place}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`hidden sm:inline-flex px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(ev.status)}`}
                            >
                              {ev.status}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: 'event-detail', eventId: ev.id })
                              }
                              className="pb-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                            >
                              Detail
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              2. JADWAL (INTERACTIVE MONTHLY CALENDAR + AGENDA MANAGEMENT)
              ----------------------------------------------------------------- */}
          {activeTab === 'schedule' && (
            <div data-testid="ws-view-schedule" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                    MEDIA AGENDA · KALENDER KEGIATAN
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                    Jadwal Presscon &amp; Briefing
                  </h1>
                  <p className="text-sm text-[#D4C6B5] mt-1">
                    Kelola jadwal, konfirmasi kehadiran redaksi, serta evaluasi
                    hasil liputan.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Filter status jadwal"
                    value={agendaFilter}
                    onChange={(e) => setAgendaFilter(e.target.value)}
                    className="rounded-full border border-[#C6B39A]/26 bg-[#3B1319]/75 px-4 py-2 text-xs text-[#F5EFE6] focus:outline-none focus:border-[#E4D4BE]"
                  >
                    {[
                      'Semua',
                      'Menunggu konfirmasi',
                      'Terkonfirmasi',
                      'Terlaksana',
                      'Dibatalkan',
                    ].map((s) => (
                      <option key={s} value={s} className="bg-[#280B0F]">
                        Status: {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setModal({ type: 'event-form', defaultDate: selectedDate })
                    }
                    className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jadwalkan Presscon</span>
                  </button>
                </div>
              </div>

              {/* 3-Column Sketch Layout: Kalender | Tanggal Terpilih | Agenda Mendatang */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Calendar Card */}
                <div className="lg:col-span-5 ios-glass-card rounded-[26px] p-6">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <button
                      type="button"
                      aria-label="Bulan sebelumnya"
                      onClick={() =>
                        setCalendarMonth(
                          (prev) =>
                            new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
                        )
                      }
                      className="pb-btn-secondary w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <h2 className="font-modern font-bold text-base text-[#F5EFE6] capitalize">
                      {calendarMonth.toLocaleDateString('id-ID', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </h2>
                    <button
                      type="button"
                      aria-label="Bulan berikutnya"
                      onClick={() =>
                        setCalendarMonth(
                          (prev) =>
                            new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
                        )
                      }
                      className="pb-btn-secondary w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
                    {WEEKDAYS.map((day) => (
                      <span
                        key={day}
                        className="font-mono-ui text-[10px] uppercase text-[#B09D87]"
                      >
                        {day}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((cell, idx) => {
                      if (!cell.isoDate) {
                        return <span key={`blank-${idx}`} />;
                      }
                      const iso = cell.isoDate;
                      const isSelected = iso === selectedDate;
                      const isToday = iso === todayIso;
                      const hasEvent = filteredEvents.some(
                        (e) => e.date === iso,
                      );

                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => setSelectedDate(iso)}
                          className={`relative h-10 rounded-xl font-mono-ui text-xs flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'pb-btn-primary font-bold'
                              : isToday
                                ? 'border border-[#C6B39A]/60 text-[#F5EFE6] bg-[#8D3A3C]/30'
                                : 'text-[#E4D4BE] hover:bg-[#C6B39A]/12'
                          }`}
                        >
                          <span>{cell.dayNumber}</span>
                          {hasEvent && (
                            <span
                              className={`absolute bottom-1.5 w-1.5 h-1.5 rounded-full ${
                                isSelected ? 'bg-[#23090C]' : 'bg-[#C6B39A]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(todayIso);
                        setCalendarMonth(new Date());
                      }}
                      className="pb-btn-secondary px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                    >
                      Hari Ini
                    </button>
                    <span className="font-mono-ui text-[10px] text-[#B09D87]">
                      ● Titik menandakan agenda aktif
                    </span>
                  </div>
                </div>

                {/* Selected Date Agenda */}
                <div className="lg:col-span-4 ios-glass-card rounded-[26px] p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                      AGENDA TANGGAL TERPILIH
                    </p>
                    <h2 className="font-modern font-bold text-xl text-[#F5EFE6] mt-1">
                      {formatIdDate(selectedDate)}
                    </h2>

                    <div className="mt-4 space-y-3">
                      {selectedDateEvents.length === 0 ? (
                        <p className="text-sm text-[#B09D87] py-6">
                          Tidak ada kegiatan terjadwal pada tanggal ini.
                        </p>
                      ) : (
                        selectedDateEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded-2xl border border-[#C6B39A]/16 bg-[#240A0E]/70 p-4 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-modern font-semibold text-sm text-[#F5EFE6]">
                                {ev.title}
                              </p>
                              <span
                                className={`px-2 py-0.5 rounded-full font-mono-ui text-[10px] shrink-0 ${statusBadgeClass(ev.status)}`}
                              >
                                {ev.status}
                              </span>
                            </div>
                            <p className="font-mono-ui text-[11px] text-[#C6B39A]">
                              {ev.time} WIB · {ev.place}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: 'event-detail', eventId: ev.id })
                              }
                              className="pb-btn-secondary px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                            >
                              Buka Detail
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setModal({ type: 'event-form', defaultDate: selectedDate })
                    }
                    className="pb-btn-secondary w-full py-2.5 rounded-full text-xs font-medium cursor-pointer"
                  >
                    + Tambah Agenda Tanggal Ini
                  </button>
                </div>

                {/* Upcoming Compact Column */}
                <div className="lg:col-span-3 ios-glass-card rounded-[26px] p-6">
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                    AGENDA MENDATANG
                  </p>
                  <div className="mt-4 space-y-3">
                    {upcomingEvents.length === 0 ? (
                      <p className="text-sm text-[#B09D87]">
                        Belum ada agenda mendatang.
                      </p>
                    ) : (
                      upcomingEvents.slice(0, 4).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            setModal({ type: 'event-detail', eventId: ev.id })
                          }
                          className="w-full text-left rounded-2xl border border-[#C6B39A]/14 bg-[#240A0E]/65 hover:border-[#C6B39A]/40 p-3.5 transition-colors cursor-pointer"
                        >
                          <p className="font-mono-ui text-[10px] text-[#C6B39A]">
                            {formatIdDate(ev.date)} · {ev.time}
                          </p>
                          <p className="font-modern font-semibold text-xs text-[#F5EFE6] mt-1 line-clamp-2">
                            {ev.title}
                          </p>
                          <span
                            className={`mt-2 inline-flex px-2 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(ev.status)}`}
                          >
                            {ev.status}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* All Events List */}
              <section className="ios-glass-card rounded-[26px] p-6">
                <h2 className="font-modern font-bold text-lg text-[#F5EFE6] mb-3">
                  Semua Jadwal ({filteredEvents.length})
                </h2>
                {filteredEvents.length === 0 ? (
                  <p className="text-sm text-[#B09D87] py-4">
                    Belum ada jadwal yang sesuai filter status.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#C6B39A]/14">
                    {filteredEvents
                      .slice()
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((ev) => {
                        const j = state.journalists.find(
                          (item) => item.id === ev.jid,
                        );
                        return (
                          <li
                            key={ev.id}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="font-modern font-semibold text-sm text-[#F5EFE6]">
                                {ev.title}
                              </p>
                              <p className="font-mono-ui text-[11px] text-[#B09D87] mt-0.5">
                                {formatIdDate(ev.date)} · {ev.time} WIB ·{' '}
                                {ev.place}
                                {j ? ` · ${j.name} (${j.ph})` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(ev.status)}`}
                              >
                                {ev.status}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setModal({
                                    type: 'event-detail',
                                    eventId: ev.id,
                                  })
                                }
                                className="pb-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                              >
                                Detail
                              </button>
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* -----------------------------------------------------------------
              3. KATALOG MEDIA (16-BOOK TIERED VISUAL BOOKSHELF + 3D CAROUSEL + OPEN 3D BOOK)
              ----------------------------------------------------------------- */}
          {activeTab === 'catalog' && (
            <div data-testid="ws-view-catalog" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                    LOG BOOK MEDIA · {allMediaBooks.length} BUKU MEDIA ·{' '}
                    {state.journalists.length} JURNALIS
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                    Katalog Rak Buku Media
                  </h1>
                  <p className="text-sm text-[#D4C6B5] mt-1">
                    16 buku media nasional tersusun rapi pada rak editorial —
                    masing-masing memuat 5 jurnalis lengkap dengan foto, POV,
                    dan riwayat liputan. Klik buku untuk membuka halamannya.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModal({ type: 'journalist-form' })}
                  data-testid="ws-add-journalist-btn"
                  className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+ Tambah Kontak</span>
                </button>
              </div>

              {/* Search + Desk Capsules + View Mode Toggle */}
              <div className="ios-glass-card rounded-[24px] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-[#C6B39A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={catalogQuery}
                      onChange={(e) => setCatalogQuery(e.target.value)}
                      placeholder="Cari 16 media, nama jurnalis, fokus liputan, atau jenis media..."
                      className="w-full rounded-full border border-[#C6B39A]/22 bg-[#23090D]/80 pl-10 pr-4 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#9A8570] focus:border-[#E4D4BE] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex pb-nav-track p-1 rounded-full gap-1">
                      <button
                        type="button"
                        data-testid="ws-view-mode-bookshelf"
                        onClick={() => {
                          setCatalogView('bookshelf');
                          setStageMode('featured');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                          catalogView === 'bookshelf'
                            ? 'pb-nav-capsule-active text-[#F5EFE6]'
                            : 'text-[#C6B39A]/80 hover:text-[#F5EFE6]'
                        }`}
                      >
                        <Library className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Rak Buku</span>
                      </button>
                      <button
                        type="button"
                        data-testid="ws-view-mode-carousel3d"
                        onClick={() => {
                          setCatalogView('carousel3d');
                          setStageMode('featured');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                          catalogView === 'carousel3d'
                            ? 'pb-nav-capsule-active text-[#F5EFE6]'
                            : 'text-[#C6B39A]/80 hover:text-[#F5EFE6]'
                        }`}
                      >
                        <ArrowLeftRight
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        <span>3D Geser</span>
                      </button>
                      <button
                        type="button"
                        data-testid="ws-view-mode-list"
                        onClick={() => {
                          setCatalogView('list');
                          setStageMode('featured');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                          catalogView === 'list'
                            ? 'pb-nav-capsule-active text-[#F5EFE6]'
                            : 'text-[#C6B39A]/80 hover:text-[#F5EFE6]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Daftar</span>
                      </button>
                    </div>

                    {(catalogQuery || catalogDesk !== 'Semua') && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogQuery('');
                          setCatalogDesk('Semua');
                        }}
                        className="pb-btn-secondary px-3 py-2 rounded-full text-xs cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Desk & Media Type Filter Capsules */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    'Semua',
                    'Televisi',
                    'Digital',
                    'TV & digital',
                    ...WORKSPACE_DESKS,
                  ].map((d) => {
                    const active = catalogDesk === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setCatalogDesk(d)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'pb-nav-capsule-active text-[#F5EFE6]'
                            : 'border border-[#C6B39A]/18 bg-[#240A0E]/60 text-[#C6B39A] hover:border-[#C6B39A]/45 hover:text-[#F5EFE6]'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tiered Visual Bookshelf OR Horizontal 3D Carousel OR Inline Open Book OR List View */}
              {filteredJournalists.length === 0 ? (
                <div className="ios-glass-card rounded-[24px] p-10 text-center space-y-3">
                  <p className="text-sm text-[#D4C6B5]">
                    Tidak ada dossier jurnalis yang cocok dengan filter saat ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogQuery('');
                      setCatalogDesk('Semua');
                    }}
                    className="pb-btn-primary px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    Tampilkan Semua Dossier
                  </button>
                </div>
              ) : catalogView === 'bookshelf' && stageMode !== 'reader' ? (
                <section className="ios-glass-card rounded-[28px] p-5 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[#C6B39A]">
                      MENAMPILKAN {catalogVisibleBooks.length} BUKU MEDIA ·{' '}
                      {filteredJournalists.length} JURNALIS TERKURASI
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCatalogView('carousel3d');
                        setStageMode('featured');
                      }}
                      className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                    >
                      <ArrowLeftRight
                        className="w-3.5 h-3.5 text-[#C6B39A]"
                        aria-hidden="true"
                      />
                      <span>Buka Mode Geser 3D</span>
                    </button>
                  </div>

                  <MediaBookshelfGrid
                    books={catalogVisibleBooks}
                    selectedBookId={activeCatalogBook.id}
                    reducedMotion={reducedMotion}
                    onSelectBook={(bookId) => {
                      setSelectedBookId(bookId);
                      setPageIndex(0);
                      setStageMode('reader');
                    }}
                  />
                </section>
              ) : catalogView !== 'list' ? (
                <section className="ios-glass-card rounded-[28px] p-4 sm:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
                    {/* Left Media Log Book Detail & Separate Dot-Toggled Cards (Visible When 3D Book Is Opened) */}
                    {stageMode === 'reader' && (
                      <aside
                        data-testid="ws-open-book-panel"
                        className="lg:col-span-4 order-2 lg:order-1 space-y-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            data-testid="ws-back-to-shelf"
                            onClick={() => setStageMode('featured')}
                            className="pb-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Kembali ke Rak</span>
                          </button>

                          {activeJournalist.verified && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2C5947]/40 text-[#BCE6D2] border border-[#6BB896]/35 font-mono-ui text-[10px] whitespace-nowrap">
                              <ShieldCheck
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Terverifikasi TMC</span>
                            </span>
                          )}
                        </div>

                        <div>
                          <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                            KATALOG: {activeBook.name} · {activeBook.code} ·{' '}
                            {activeBook.journalists.length} JURNALIS
                          </p>
                          <h2 className="font-display italic text-3xl sm:text-[34px] leading-[1.1] text-[#F5EFE6] mt-1">
                            {activeJournalist.name}
                          </h2>
                          <p className="text-xs text-[#D4C6B5] mt-1">
                            {activeJournalist.role} · Desk{' '}
                            {activeJournalist.desk} · {activeJournalist.city}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono-ui text-[11px] text-[#C6B39A]">
                          {activeJournalist.tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>

                        {/* Separate Small Circle / Dot Toggle #1: Preferensi Liputan (POV) & Spesialisasi */}
                        <div className="rounded-2xl border border-[#C6B39A]/16 bg-[#240A0E]/70 overflow-hidden transition-colors">
                          <button
                            type="button"
                            data-testid="ws-toggle-pov-dot"
                            aria-expanded={showPovCard}
                            aria-controls="ws-pov-card-body"
                            onClick={() => setShowPovCard((prev) => !prev)}
                            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left cursor-pointer hover:bg-[#3B1319]/40 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`relative inline-flex items-center justify-center w-5 h-5 rounded-full border shrink-0 transition-all duration-200 ${
                                  showPovCard
                                    ? 'border-[#E4D4BE]/85 bg-[#8D3A3C]/55 shadow-[0_0_12px_rgba(198,179,154,0.45)]'
                                    : 'border-[#C6B39A]/45 bg-[#20080C]/80'
                                }`}
                                aria-hidden="true"
                              >
                                <span
                                  className={`rounded-full transition-all duration-200 ${
                                    showPovCard
                                      ? 'w-2 h-2 bg-[#F5EFE6]'
                                      : 'w-1.5 h-1.5 bg-[#C6B39A]/70'
                                  }`}
                                />
                              </span>
                              <span className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-[#E4D4BE] truncate">
                                Preferensi &amp; Spesialisasi
                              </span>
                            </div>
                            <span className="font-mono-ui text-[9px] uppercase tracking-[0.14em] text-[#B09D87] shrink-0 whitespace-nowrap">
                              {showPovCard ? 'Tutup' : 'Buka'}
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {showPovCard && (
                              <motion.div
                                id="ws-pov-card-body"
                                data-testid="ws-pov-card"
                                initial={
                                  reducedMotion
                                    ? false
                                    : { height: 0, opacity: 0 }
                                }
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={
                                  reducedMotion
                                    ? undefined
                                    : { height: 0, opacity: 0 }
                                }
                                transition={{
                                  duration: 0.24,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="overflow-hidden"
                              >
                                <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#C6B39A]/14 space-y-2.5">
                                  <div>
                                    <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                                      Preferensi Liputan (POV)
                                    </p>
                                    <p className="text-xs sm:text-sm text-[#EAE0D2] leading-relaxed mt-1">
                                      {activeJournalist.pov}
                                    </p>
                                  </div>
                                  <div className="pt-2 border-t border-[#C6B39A]/14">
                                    <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                                      Spesialisasi
                                    </p>
                                    <p className="text-xs text-[#D4C6B5] leading-relaxed mt-1">
                                      {activeJournalist.summary}
                                    </p>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Separate Small Circle / Dot Toggle #2: Daftar Jurnalis */}
                        <div className="rounded-2xl border border-[#C6B39A]/16 bg-[#20080C]/75 overflow-hidden transition-colors">
                          <button
                            type="button"
                            data-testid="ws-toggle-journalists-dot"
                            aria-expanded={showJournalistList}
                            aria-controls="ws-journalist-list-body"
                            onClick={() =>
                              setShowJournalistList((prev) => !prev)
                            }
                            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left cursor-pointer hover:bg-[#3B1319]/40 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`relative inline-flex items-center justify-center w-5 h-5 rounded-full border shrink-0 transition-all duration-200 ${
                                  showJournalistList
                                    ? 'border-[#E4D4BE]/85 bg-[#8D3A3C]/55 shadow-[0_0_12px_rgba(198,179,154,0.45)]'
                                    : 'border-[#C6B39A]/45 bg-[#240A0E]/80'
                                }`}
                                aria-hidden="true"
                              >
                                <span
                                  className={`rounded-full transition-all duration-200 ${
                                    showJournalistList
                                      ? 'w-2 h-2 bg-[#F5EFE6]'
                                      : 'w-1.5 h-1.5 bg-[#C6B39A]/70'
                                  }`}
                                />
                              </span>
                              <span className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-[#E4D4BE] truncate">
                                Daftar Jurnalis {activeBook.name}
                              </span>
                            </div>
                            <span className="font-mono-ui text-[10px] text-[#C6B39A] shrink-0 whitespace-nowrap">
                              {activeBook.journalists.length} Jurnalis
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {showJournalistList && (
                              <motion.div
                                id="ws-journalist-list-body"
                                data-testid="ws-journalist-list-card"
                                initial={
                                  reducedMotion
                                    ? false
                                    : { height: 0, opacity: 0 }
                                }
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={
                                  reducedMotion
                                    ? undefined
                                    : { height: 0, opacity: 0 }
                                }
                                transition={{
                                  duration: 0.24,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="overflow-hidden"
                              >
                                <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#C6B39A]/14">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-1.5 max-h-[168px] overflow-y-auto pr-1">
                                    {activeBook.journalists.map((j, idx) => {
                                      const selected = idx === safePageIndex;
                                      return (
                                        <button
                                          key={j.id}
                                          type="button"
                                          data-testid={`ws-book-journalist-${idx + 1}`}
                                          onClick={() =>
                                            handleJumpToJournalistPage(idx)
                                          }
                                          className={`text-left px-2.5 py-1.5 rounded-xl text-[11px] font-modern transition-all cursor-pointer truncate border ${
                                            selected
                                              ? 'bg-[#8D3A3C]/45 border-[#E4D4BE]/55 text-[#F5EFE6] font-semibold'
                                              : 'bg-[#2C0E13]/55 border-[#C6B39A]/12 text-[#C9BAA7] hover:border-[#C6B39A]/40 hover:text-[#F5EFE6]'
                                          }`}
                                        >
                                          <span className="font-mono-ui text-[10px] text-[#C6B39A] mr-1.5">
                                            {String(idx + 1).padStart(2, '0')}
                                          </span>
                                          <span>{j.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleFavorite(activeJournalist.id)
                            }
                            className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                state.favs.includes(activeJournalist.id)
                                  ? 'fill-[#E4D4BE] text-[#E4D4BE]'
                                  : 'text-[#C6B39A]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>
                              {state.favs.includes(activeJournalist.id)
                                ? 'Difavoritkan'
                                : 'Favorit'}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-testid="ws-open-agency-contact"
                            onClick={() =>
                              setModal({
                                type: 'agency-contact',
                                journalistId: activeJournalist.id,
                              })
                            }
                            className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                          >
                            <Building2
                              className="w-3.5 h-3.5 text-[#C6B39A]"
                              aria-hidden="true"
                            />
                            <span>Kontak Agensi</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                type: 'request-form',
                                journalistId: activeJournalist.id,
                              })
                            }
                            className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ajukan Kerja Sama</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                type: 'event-form',
                                journalistId: activeJournalist.id,
                              })
                            }
                            className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                          >
                            <CalendarPlus
                              className="w-3.5 h-3.5 text-[#C6B39A]"
                              aria-hidden="true"
                            />
                            <span>+ Jadwalkan Presscon</span>
                          </button>
                        </div>
                      </aside>
                    )}

                    {/* 3D Media Log Book Canvas Stage */}
                    <div
                      className={
                        stageMode === 'reader'
                          ? 'lg:col-span-8 order-1 lg:order-2 w-full lg:sticky lg:top-20'
                          : 'lg:col-span-12 w-full'
                      }
                    >
                      <div
                        className={`relative mx-auto w-full ${
                          stageMode === 'reader'
                            ? 'h-[310px] sm:h-[520px] lg:h-[640px]'
                            : 'max-w-[980px] h-[420px] sm:h-[480px]'
                        }`}
                      >
                        <div
                          className="absolute inset-0 stage-warm-glow pointer-events-none"
                          aria-hidden="true"
                        />
                        <BookStage3D
                          mediaBooks={catalogMediaBooks}
                          filteredIds={catalogFilteredBookIds}
                          selectedId={activeCatalogBook.id}
                          viewMode={stageMode}
                          pageIndex={safePageIndex}
                          lightPreset={lightPreset}
                          reducedMotion={reducedMotion}
                          pageTurnNonce={pageTurnNonce}
                          logbookEntries={liveBookLogbook}
                          onSelectFromShelf={(id) => {
                            setSelectedBookId(id as MediaBookId);
                            setPageIndex(0);
                            setStageMode('featured');
                          }}
                          onOpenSelected={() => {
                            setPageIndex(0);
                            setStageMode('reader');
                          }}
                          onTurnPage={handleTurnPage}
                          onStepSelection={handleStepBook}
                        />
                      </div>

                      {/* Page Pagination Controls Centered Directly Beneath the Open 3D Book */}
                      {stageMode === 'reader' && (
                        <div
                          data-testid="ws-book-pagination-bar"
                          className="mt-3.5 flex items-center justify-center gap-2 sm:gap-5 flex-nowrap"
                        >
                          <button
                            type="button"
                            data-testid="ws-page-prev"
                            onClick={() => handleTurnPage(-1)}
                            disabled={safePageIndex === 0}
                            className="pb-btn-secondary inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ChevronLeft
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Sebelumnya</span>
                          </button>

                          <span
                            data-testid="ws-page-counter"
                            className="font-mono-ui text-[11px] sm:text-xs text-[#E4D4BE] whitespace-nowrap shrink-0 tabular-nums px-0.5 sm:px-1"
                          >
                            Jurnalis {String(safePageIndex + 1).padStart(2, '0')}{' '}
                            /{' '}
                            {String(activeBook.journalists.length).padStart(
                              2,
                              '0',
                            )}
                          </span>

                          <button
                            type="button"
                            data-testid="ws-page-next"
                            onClick={() => handleTurnPage(1)}
                            disabled={
                              safePageIndex >= activeBook.journalists.length - 1
                            }
                            className="pb-btn-secondary inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Selanjutnya</span>
                            <ChevronRight
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stage Bottom Controls */}
                  {stageMode !== 'reader' && (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleStepBook(-1)}
                          aria-label="Log book media sebelumnya"
                          className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <div className="px-1.5 font-mono-ui text-xs text-[#C9BAA7] flex items-center gap-2">
                          <span className="text-[#E4D4BE]">
                            {String(activeCatalogBookIndex + 1).padStart(
                              2,
                              '0',
                            )}{' '}
                            /{' '}
                            {String(catalogVisibleBooks.length).padStart(
                              2,
                              '0',
                            )}
                          </span>
                          <span className="text-[#7B694E]">·</span>
                          <span className="font-modern font-semibold text-sm text-[#F5EFE6]">
                            {activeCatalogBook.name}
                          </span>
                          <span className="hidden sm:inline text-[#B09D87]">
                            — {activeCatalogBook.journalists.length} Jurnalis (
                            {activeCatalogBook.mediaCategory})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStepBook(1)}
                          aria-label="Log book media berikutnya"
                          className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#E4D4BE] cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPageIndex(0);
                            setStageMode('reader');
                          }}
                          data-testid="ws-catalog-open-book"
                          className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Buka Log Book Media</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setStageMode((prev) =>
                              prev === 'shelf' ? 'featured' : 'shelf',
                            )
                          }
                          className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                        >
                          <ArrowLeftRight
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {stageMode === 'shelf'
                              ? 'Mode Geser 3D'
                              : 'Deret Rak 3D'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={onCycleLight}
                          className="pb-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-[#D4C6B5] cursor-pointer"
                        >
                          <Sun
                            className="w-3.5 h-3.5 text-[#C6B39A]"
                            aria-hidden="true"
                          />
                          <span>Cahaya: {LIGHT_LABELS[lightPreset]}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              ) : (
                /* Directory List Mode */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredJournalists.map((j) => {
                    const isFav = state.favs.includes(j.id);
                    return (
                      <article
                        key={j.id}
                        className="ios-glass-card rounded-[24px] p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-11 h-11 rounded-2xl flex items-center justify-center font-display italic text-lg text-[#F5EFE6] border border-[#C6B39A]/30 shrink-0"
                                style={{ backgroundColor: j.theme.coverBg }}
                              >
                                {getInitials(j.name)}
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-modern font-bold text-base text-[#F5EFE6] truncate">
                                  {j.name}
                                </h3>
                                <p className="font-mono-ui text-[11px] text-[#C6B39A] truncate">
                                  {j.ph} · {j.desk}
                                </p>
                              </div>
                            </div>
                            {j.verified && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2C5947]/40 text-[#BCE6D2] border border-[#6BB896]/35 font-mono-ui text-[10px] shrink-0">
                                <Check className="w-3 h-3" aria-hidden="true" />
                                <span>TMC</span>
                              </span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm text-[#D4C6B5] leading-relaxed line-clamp-2">
                            {j.summary}
                          </p>
                          <p className="text-xs text-[#B09D87] line-clamp-1">
                            <span className="text-[#C6B39A]">POV:</span> {j.pov}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleFavorite(j.id)}
                              className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer"
                              aria-label={
                                isFav ? 'Hapus dari favorit' : 'Simpan favorit'
                              }
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  isFav
                                    ? 'fill-[#E4D4BE] text-[#E4D4BE]'
                                    : 'text-[#C6B39A]'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({
                                  type: 'agency-contact',
                                  journalistId: j.id,
                                })
                              }
                              className="pb-btn-secondary px-3 py-2 rounded-full text-xs font-medium cursor-pointer"
                            >
                              Kontak Agensi
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenJournalistBook(j.id)}
                            className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                          >
                            <BookOpen
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Buka Profil</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* -----------------------------------------------------------------
              4. SMART MATCHING (BRIEF -> KEYWORD & DESK RECOMMENDATION ENGINE)
              ----------------------------------------------------------------- */}
          {activeTab === 'matching' && (
            <div data-testid="ws-view-matching" className="space-y-6">
              <div>
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                  SMART JOURNALIST MATCHING
                </p>
                <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                  Temukan Jurnalis yang Paling Relevan
                </h1>
                <p className="text-sm text-[#D4C6B5] mt-1">
                  Masukkan topik cerita dan kebutuhan liputan untuk memetakan
                  jurnalis yang selaras berdasarkan desk, media, dan POV.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleRunSmartMatch}
                  className="lg:col-span-5 ios-glass-card rounded-[26px] p-6 space-y-4 h-fit"
                >
                  <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                    Brief Publikasi
                  </h2>

                  <div>
                    <label
                      htmlFor="match-desk"
                      className="block font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A] mb-1.5"
                    >
                      Bidang Liputan / Desk
                    </label>
                    <select
                      id="match-desk"
                      value={matchDesk}
                      onChange={(e) => setMatchDesk(e.target.value)}
                      className="w-full rounded-xl border border-[#C6B39A]/24 bg-[#20080C]/85 px-3.5 py-2.5 text-sm text-[#F5EFE6]"
                    >
                      <option value="Semua" className="bg-[#280B0F]">
                        Semua Bidang
                      </option>
                      {WORKSPACE_DESKS.map((d) => (
                        <option key={d} value={d} className="bg-[#280B0F]">
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="match-media"
                      className="block font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A] mb-1.5"
                    >
                      Media Pilihan (Opsional)
                    </label>
                    <select
                      id="match-media"
                      value={matchMedia}
                      onChange={(e) => setMatchMedia(e.target.value)}
                      className="w-full rounded-xl border border-[#C6B39A]/24 bg-[#20080C]/85 px-3.5 py-2.5 text-sm text-[#F5EFE6]"
                    >
                      <option value="" className="bg-[#280B0F]">
                        Semua Media
                      </option>
                      {uniqueMediaHouses.map((m) => (
                        <option key={m} value={m} className="bg-[#280B0F]">
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="match-brief"
                      className="block font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A] mb-1.5"
                    >
                      Topik / Kata Kunci Cerita
                    </label>
                    <textarea
                      id="match-brief"
                      rows={4}
                      value={matchBrief}
                      onChange={(e) => setMatchBrief(e.target.value)}
                      placeholder="Contoh: riset kampus, regulasi AI, transisi energi ESG, inovasi startup..."
                      className="w-full rounded-xl border border-[#C6B39A]/24 bg-[#20080C]/85 px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#9A8570]"
                    />
                  </div>

                  <button
                    type="submit"
                    data-testid="ws-run-match-btn"
                    className="pb-btn-primary w-full py-3 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    Cari Rekomendasi Jurnalis →
                  </button>
                </form>

                <div className="lg:col-span-7 ios-glass-card rounded-[26px] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                      Hasil Rekomendasi
                    </h2>
                    {matchResults && (
                      <span className="font-mono-ui text-xs text-[#C6B39A]">
                        {matchResults.length} kandidat ditemukan
                      </span>
                    )}
                  </div>

                  {matchResults === null ? (
                    <div className="rounded-2xl border border-dashed border-[#C6B39A]/24 bg-[#23090D]/55 p-10 text-center space-y-2">
                      <Compass
                        className="w-8 h-8 text-[#C6B39A] mx-auto"
                        aria-hidden="true"
                      />
                      <p className="text-sm text-[#D4C6B5]">
                        Isi brief publikasi di sebelah kiri untuk memetakan
                        jurnalis paling relevan.
                      </p>
                    </div>
                  ) : matchResults.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#C6B39A]/24 bg-[#23090D]/55 p-8 text-center">
                      <p className="text-sm text-[#D4C6B5]">
                        Belum ada kecocokan langsung. Coba perluas kata kunci
                        atau pilih &ldquo;Semua Bidang&rdquo;.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {matchResults.map(({ journalist, matchedTerms }) => (
                        <article
                          key={journalist.id}
                          className="rounded-2xl border border-[#C6B39A]/18 bg-[#240A0E]/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-modern font-bold text-base text-[#F5EFE6]">
                                {journalist.name}
                              </h3>
                              <span className="font-mono-ui text-[11px] text-[#C6B39A]">
                                {journalist.ph} · {journalist.desk}
                              </span>
                            </div>
                            <p className="text-xs text-[#D4C6B5] line-clamp-2">
                              {journalist.pov}
                            </p>
                            {matchedTerms.length > 0 && (
                              <p className="font-mono-ui text-[10px] text-[#E4D4BE]">
                                Kata kunci cocok: {matchedTerms.join(', ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenJournalistBook(journalist.id)
                              }
                              className="pb-btn-secondary px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                            >
                              Buka Profil
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({
                                  type: 'request-form',
                                  journalistId: journalist.id,
                                })
                              }
                              className="pb-btn-primary px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer"
                            >
                              Ajukan
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              5. PRESSCONNECT (ONE-DOOR COLLABORATION REQUESTS)
              ----------------------------------------------------------------- */}
          {activeTab === 'connect' && (
            <div data-testid="ws-view-connect" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                    PRESSCONNECT · SATU PINTU AGENSI
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                    Pengajuan Kerja Sama Media
                  </h1>
                  <p className="text-sm text-[#D4C6B5] mt-1">
                    Ajukan wawancara, distribusi rilis, atau press conference
                    secara etis dan terpantau melalui {state.agency.name}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModal({ type: 'request-form' })}
                  data-testid="ws-new-request-btn"
                  className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pengajuan Baru</span>
                </button>
              </div>

              {/* Quiet Workflow Step Ribbon */}
              <div className="ios-glass-card rounded-[22px] px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono-ui text-[11px] text-[#C6B39A]">
                {[
                  '01 Ajukan Brief',
                  '02 Tinjau di Agensi',
                  '03 Jadwalkan Presscon',
                  '04 Konfirmasi Kehadiran',
                  '05 Evaluasi & Clipping',
                ].map((step, i) => (
                  <span key={step} className="inline-flex items-center gap-2">
                    <span className="text-[#E4D4BE]">{step}</span>
                    {i < 4 && (
                      <ArrowRight
                        className="w-3 h-3 text-[#7B694E]"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                ))}
              </div>

              <div className="space-y-4">
                {state.requests.length === 0 ? (
                  <div className="ios-glass-card rounded-[26px] p-10 text-center space-y-3">
                    <p className="text-sm text-[#D4C6B5]">
                      Belum ada pengajuan kerja sama media.
                    </p>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'request-form' })}
                      className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                    >
                      Buat Pengajuan Pertama
                    </button>
                  </div>
                ) : (
                  state.requests
                    .slice()
                    .reverse()
                    .map((req) => {
                      const j = state.journalists.find(
                        (item) => item.id === req.jid,
                      );
                      return (
                        <article
                          key={req.id}
                          className="ios-glass-card rounded-[24px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                                {req.title}
                              </h2>
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(req.status)}`}
                              >
                                {req.status}
                              </span>
                            </div>
                            <p className="font-mono-ui text-[11px] text-[#C6B39A]">
                              {req.type} · {j ? `${j.name} (${j.ph})` : 'Jurnalis'}{' '}
                              · {req.org} · {formatIdDate(req.date)}
                            </p>
                            <p className="text-sm text-[#D4C6B5] leading-relaxed">
                              {req.brief}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {req.status === 'Disetujui' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModal({
                                    type: 'event-form',
                                    journalistId: req.jid,
                                    requestId: req.id,
                                  })
                                }
                                className="pb-btn-primary px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                              >
                                Jadwalkan Presscon →
                              </button>
                            )}
                            {req.status === 'Menunggu agensi' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewRequest(req.id, 'Dibatalkan')
                                }
                                className="px-4 py-2 rounded-full border border-[#C96E71]/40 bg-[#8D3A3C]/25 text-[#F8CFD0] text-xs font-medium hover:bg-[#8D3A3C]/45 cursor-pointer"
                              >
                                Batalkan
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })
                )}
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              6. FAVORIT (PRIORITY SAVED JOURNALISTS)
              ----------------------------------------------------------------- */}
          {activeTab === 'favorites' && (
            <div data-testid="ws-view-favorites" className="space-y-6">
              <div>
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                  CURATED PRIORITY CONTACTS
                </p>
                <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                  Jurnalis Favorit
                </h1>
                <p className="text-sm text-[#D4C6B5] mt-1">
                  Daftar jurnalis prioritas yang Anda simpan untuk kolaborasi
                  cepat.
                </p>
              </div>

              {favoriteJournalists.length === 0 ? (
                <div className="ios-glass-card rounded-[26px] p-10 text-center space-y-3">
                  <p className="text-sm text-[#D4C6B5]">
                    Belum ada jurnalis yang disimpan ke favorit.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('catalog')}
                    className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    Jelajahi Katalog Media →
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {favoriteJournalists.map((j) => (
                    <article
                      key={j.id}
                      className="ios-glass-card rounded-[24px] p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                              {j.name}
                            </h2>
                            <p className="font-mono-ui text-xs text-[#C6B39A]">
                              {j.ph} · {j.desk} · {j.city}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleFavorite(j.id)}
                            aria-label="Hapus dari favorit"
                            className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer"
                          >
                            <Star
                              className="w-4 h-4 fill-[#E4D4BE] text-[#E4D4BE]"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                        <p className="text-sm text-[#D4C6B5] leading-relaxed">
                          {j.pov}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenJournalistBook(j.id)}
                          className="pb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Buka Profil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              type: 'agency-contact',
                              journalistId: j.id,
                            })
                          }
                          className="pb-btn-secondary px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                        >
                          Kontak Agensi
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              type: 'event-form',
                              journalistId: j.id,
                            })
                          }
                          className="pb-btn-secondary px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
                        >
                          + Jadwalkan
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* -----------------------------------------------------------------
              7. RIWAYAT KERJA SAMA (LOGBOOK + MEDIA CLIPPING + CSV EXPORT)
              ----------------------------------------------------------------- */}
          {activeTab === 'history' && (
            <div data-testid="ws-view-history" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                    MEDIA RELATIONS LOGBOOK
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                    Riwayat Kerja Sama
                  </h1>
                  <p className="text-sm text-[#D4C6B5] mt-1">
                    Dokumentasi hasil liputan, tautan media clipping, dan
                    catatan evaluasi pasca-kegiatan.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportHistory}
                  data-testid="ws-export-csv-btn"
                  className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ekspor Laporan CSV</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex pb-nav-track p-1 rounded-full gap-1 w-fit">
                  {['Semua', 'Terlaksana', 'Dibatalkan'].map((statusOpt) => (
                    <button
                      key={statusOpt}
                      type="button"
                      onClick={() => setHistoryFilter(statusOpt)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                        historyFilter === statusOpt
                          ? 'pb-nav-capsule-active text-[#F5EFE6]'
                          : 'text-[#C6B39A]/80 hover:text-[#F5EFE6]'
                      }`}
                    >
                      {statusOpt}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search
                    className="w-4 h-4 text-[#C6B39A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={historyQuery}
                    onChange={(e) => setHistoryQuery(e.target.value)}
                    placeholder="Cari riwayat atau media..."
                    className="w-full rounded-full border border-[#C6B39A]/22 bg-[#3B1319]/65 pl-10 pr-4 py-2 text-xs text-[#F5EFE6] placeholder:text-[#9A8570] focus:border-[#E4D4BE] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {filteredHistory.length === 0 ? (
                  <div className="ios-glass-card rounded-[24px] p-10 text-center">
                    <p className="text-sm text-[#D4C6B5]">
                      Belum ada riwayat kerja sama yang sesuai pencarian.
                    </p>
                  </div>
                ) : (
                  filteredHistory.map((item) => {
                    const safeClip = sanitizeHttpUrl(item.clip);
                    return (
                      <article
                        key={item.id}
                        className="ios-glass-card rounded-[24px] p-6 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                              {item.title}
                            </h2>
                            <p className="font-mono-ui text-xs text-[#C6B39A] mt-0.5">
                              Media: {item.media} · {formatIdDate(item.date)}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(item.status)}`}
                          >
                            {item.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87]">
                              Media Clipping:
                            </span>
                            {safeClip ? (
                              <a
                                href={safeClip}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#E4D4BE] underline decoration-[#C6B39A]/50 hover:text-[#F5EFE6]"
                              >
                                <span>Buka Publikasi</span>
                                <ExternalLink
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              </a>
                            ) : (
                              <span className="text-[#9A8570]">
                                Belum ada tautan
                              </span>
                            )}
                          </div>
                          <p className="text-[#D4C6B5]">
                            <span className="font-mono-ui text-[11px] uppercase tracking-wider text-[#B09D87] mr-1.5">
                              Catatan:
                            </span>
                            {item.note}
                          </p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              8. AGENSI PENYALUR (TMC DESK: APPROVE, CONFIRM, VERIFY DIRECTORY)
              ----------------------------------------------------------------- */}
          {activeTab === 'agency' && (
            <div data-testid="ws-view-agency" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                    AGENCY LIAISON WORKSPACE
                  </p>
                  <h1 className="font-modern font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#F5EFE6] mt-1">
                    {state.agency.name}
                  </h1>
                  <p className="text-sm text-[#D4C6B5] mt-1">
                    Tinjau pengajuan PressConnect, konfirmasi kehadiran agenda
                    media, dan verifikasi dossier jurnalis.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModal({ type: 'agency-settings' })}
                  className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                >
                  <Building2
                    className="w-3.5 h-3.5 text-[#C6B39A]"
                    aria-hidden="true"
                  />
                  <span>Atur Kontak Agensi</span>
                </button>
              </div>

              {/* Incoming PressConnect Requests */}
              <section className="ios-glass-card rounded-[26px] p-6 space-y-4">
                <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                  Pengajuan Masuk ({state.requests.length})
                </h2>
                {state.requests.length === 0 ? (
                  <p className="text-sm text-[#B09D87]">
                    Belum ada pengajuan dari praktisi PR.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#C6B39A]/14">
                    {state.requests
                      .slice()
                      .reverse()
                      .map((req) => {
                        const j = state.journalists.find(
                          (item) => item.id === req.jid,
                        );
                        return (
                          <li
                            key={req.id}
                            className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="font-modern font-semibold text-sm text-[#F5EFE6]">
                                {req.title}
                              </p>
                              <p className="font-mono-ui text-[11px] text-[#C6B39A]">
                                {req.type} · {j?.name || 'Jurnalis'} · {req.org}{' '}
                                · {formatIdDate(req.date)}
                              </p>
                              <p className="text-xs text-[#D4C6B5]">
                                {req.brief}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(req.status)}`}
                              >
                                {req.status}
                              </span>
                              {req.status === 'Menunggu agensi' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleReviewRequest(req.id, 'Disetujui')
                                    }
                                    className="pb-btn-primary px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                                  >
                                    Setujui
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleReviewRequest(req.id, 'Ditolak')
                                    }
                                    className="px-3.5 py-1.5 rounded-full border border-[#C96E71]/40 bg-[#8D3A3C]/25 text-[#F8CFD0] text-xs font-medium cursor-pointer"
                                  >
                                    Tolak
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </section>

              {/* Event Attendance Confirmation */}
              <section className="ios-glass-card rounded-[26px] p-6 space-y-4">
                <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                  Konfirmasi Kehadiran Agenda ({state.events.length})
                </h2>
                {state.events.length === 0 ? (
                  <p className="text-sm text-[#B09D87]">
                    Belum ada kegiatan media terjadwal.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#C6B39A]/14">
                    {state.events.map((ev) => (
                      <li
                        key={ev.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-modern font-semibold text-sm text-[#F5EFE6]">
                            {ev.title}
                          </p>
                          <p className="font-mono-ui text-[11px] text-[#B09D87]">
                            {formatIdDate(ev.date)} · {ev.time} WIB · {ev.place}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${statusBadgeClass(ev.status)}`}
                          >
                            {ev.status}
                          </span>
                          {ev.status === 'Menunggu konfirmasi' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleChangeEventStatus(
                                    ev.id,
                                    'Terkonfirmasi',
                                  )
                                }
                                className="pb-btn-primary px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                              >
                                Konfirmasi
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleChangeEventStatus(ev.id, 'Dibatalkan')
                                }
                                className="px-3.5 py-1.5 rounded-full border border-[#C96E71]/40 bg-[#8D3A3C]/25 text-[#F8CFD0] text-xs font-medium cursor-pointer"
                              >
                                Batalkan
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Directory Verification Management */}
              <section className="ios-glass-card rounded-[26px] p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-modern font-bold text-lg text-[#F5EFE6]">
                    Kelola &amp; Verifikasi Direktori ({state.journalists.length}
                    )
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'journalist-form' })}
                    className="pb-btn-secondary inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Profil Baru</span>
                  </button>
                </div>

                <ul className="divide-y divide-[#C6B39A]/14">
                  {state.journalists.map((j) => (
                    <li
                      key={j.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-modern font-semibold text-sm text-[#F5EFE6]">
                          {j.name}
                        </p>
                        <p className="font-mono-ui text-[11px] text-[#B09D87]">
                          {j.code} · {j.ph} · {j.desk}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-mono-ui text-[10px] ${
                            j.verified
                              ? 'bg-[#2C5947]/40 text-[#BCE6D2] border border-[#6BB896]/35'
                              : 'bg-[#C6B39A]/18 text-[#F2E2C6] border border-[#C6B39A]/35'
                          }`}
                        >
                          {j.verified ? 'Terverifikasi TMC' : 'Belum Verifikasi'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleVerify(j.id)}
                          className="pb-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                        >
                          {j.verified ? 'Cabut' : 'Verifikasi'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              type: 'journalist-form',
                              journalistId: j.id,
                            })
                          }
                          className="pb-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenJournalistBook(j.id)}
                          aria-label={`Buka profil ${j.name}`}
                          className="pb-btn-secondary w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUpRight
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* All Frosted-Glass Workspace Modals */}
      <WorkspaceModals
        modal={modal}
        profile={state.profile}
        agency={state.agency}
        journalists={state.journalists}
        requests={state.requests}
        events={state.events}
        onClose={() => setModal({ type: 'closed' })}
        onNotify={onNotify}
        onOpenModal={setModal}
        onSubmitRequest={handleSubmitRequest}
        onSubmitEvent={handleSubmitEvent}
        onChangeEventStatus={handleChangeEventStatus}
        onSubmitEvaluation={handleSubmitEvaluation}
        onSubmitJournalist={handleSubmitJournalist}
        onSubmitNote={handleSubmitNote}
        onSaveAgency={handleSaveAgency}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
}
