import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CalendarPlus,
  Check,
  Copy,
  Mail,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import {
  COOPERATION_TYPES,
  WORKSPACE_DESKS,
  buildAgencyMessageTemplate,
  formatIdDate,
  formatIsoDate,
  type AgencySettings,
  type EventStatus,
  type PressConnectRequest,
  type WorkspaceEvent,
  type WorkspaceJournalist,
} from '../lib/workspace';

export type WorkspaceModalState =
  | { type: 'closed' }
  | { type: 'agency-contact'; journalistId?: string }
  | { type: 'request-form'; journalistId?: string }
  | {
      type: 'event-form';
      journalistId?: string;
      requestId?: string;
      eventId?: string;
      defaultDate?: string;
    }
  | { type: 'event-detail'; eventId: string }
  | { type: 'eval-form'; eventId: string }
  | { type: 'journalist-form'; journalistId?: string }
  | { type: 'note-form' }
  | { type: 'agency-settings' }
  | { type: 'profile-settings' };

interface WorkspaceModalsProps {
  modal: WorkspaceModalState;
  profile: string;
  agency: AgencySettings;
  journalists: WorkspaceJournalist[];
  requests: PressConnectRequest[];
  events: WorkspaceEvent[];
  onClose: () => void;
  onNotify: (message: string) => void;
  onOpenModal: (next: WorkspaceModalState) => void;
  onSubmitRequest: (data: {
    jid: string;
    title: string;
    type: string;
    org: string;
    brief: string;
  }) => void;
  onSubmitEvent: (data: {
    id?: string;
    rid?: string;
    jid: string;
    title: string;
    date: string;
    time: string;
    type: string;
    place: string;
    note: string;
  }) => void;
  onChangeEventStatus: (eventId: string, status: EventStatus) => void;
  onSubmitEvaluation: (
    eventId: string,
    data: { clip: string; note: string },
  ) => void;
  onSubmitJournalist: (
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
  ) => void;
  onSubmitNote: (text: string) => void;
  onSaveAgency: (agency: AgencySettings) => void;
  onSaveProfile: (name: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#C6B39A]/24 bg-[#20080C]/85 px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#9A8570] focus:border-[#E4D4BE] focus:outline-none transition-colors';

const LABEL_CLASS =
  'block font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A] mb-1.5';

export function statusBadgeClass(status: string): string {
  if (
    status === 'Terkonfirmasi' ||
    status === 'Terlaksana' ||
    status === 'Disetujui'
  ) {
    return 'bg-[#2C5947]/40 text-[#BCE6D2] border border-[#6BB896]/35';
  }
  if (status === 'Ditolak' || status === 'Dibatalkan') {
    return 'bg-[#8D3A3C]/45 text-[#F8CFD0] border border-[#C96E71]/40';
  }
  return 'bg-[#C6B39A]/18 text-[#F2E2C6] border border-[#C6B39A]/35';
}

export function WorkspaceModals({
  modal,
  profile,
  agency,
  journalists,
  requests,
  events,
  onClose,
  onNotify,
  onOpenModal,
  onSubmitRequest,
  onSubmitEvent,
  onChangeEventStatus,
  onSubmitEvaluation,
  onSubmitJournalist,
  onSubmitNote,
  onSaveAgency,
  onSaveProfile,
}: WorkspaceModalsProps) {
  const [templateText, setTemplateText] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (modal.type === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal.type, onClose]);

  useEffect(() => {
    if (modal.type === 'agency-contact') {
      const target = journalists.find((j) => j.id === modal.journalistId);
      setTemplateText(buildAgencyMessageTemplate(agency.name, profile, target));
      setCopiedField(null);
    }
  }, [modal, agency.name, profile, journalists]);

  if (modal.type === 'closed') return null;

  const copyText = (text: string, fieldKey: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedField(fieldKey);
    onNotify(`${label} berhasil disalin.`);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === fieldKey ? null : prev));
    }, 1800);
  };

  let headingEyebrow = 'PRESSBOOK WORKSPACE';
  let headingTitle = '';
  let content: React.ReactNode = null;

  if (modal.type === 'agency-contact') {
    const target = journalists.find((j) => j.id === modal.journalistId);
    headingEyebrow = 'PENGAJUAN KERJA SAMA SATU PINTU';
    headingTitle = `Kontak ${agency.name}`;

    content = (
      <div className="space-y-4">
        {target && (
          <p className="text-sm text-[#D4C6B5]">
            Target jurnalis:{' '}
            <span className="text-[#F5EFE6] font-semibold">{target.name}</span>{' '}
            — {target.ph} ({target.desk})
          </p>
        )}

        <div className="rounded-2xl border border-[#C6B39A]/22 bg-[#23090D]/75 p-4 space-y-3">
          <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
            Informasi Liaison Resmi · PIC {agency.pic}
          </p>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6B39A]/14 bg-[#2E0E14]/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageSquare
                className="w-4 h-4 text-[#C6B39A] shrink-0"
                aria-hidden="true"
              />
              <span className="font-mono-ui text-xs text-[#F5EFE6] truncate">
                WhatsApp: {agency.phone || 'Belum diatur'}
              </span>
            </div>
            {agency.phone && (
              <button
                type="button"
                onClick={() => copyText(agency.phone, 'wa', 'Nomor WhatsApp')}
                className="pb-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer shrink-0"
              >
                {copiedField === 'wa' ? (
                  <Check className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
                <span>Salin</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6B39A]/14 bg-[#2E0E14]/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail
                className="w-4 h-4 text-[#C6B39A] shrink-0"
                aria-hidden="true"
              />
              <span className="font-mono-ui text-xs text-[#F5EFE6] truncate">
                Email: {agency.email || 'Belum diatur'}
              </span>
            </div>
            {agency.email && (
              <button
                type="button"
                onClick={() => copyText(agency.email, 'email', 'Alamat email')}
                className="pb-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer shrink-0"
              >
                {copiedField === 'email' ? (
                  <Check className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
                <span>Salin</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="agency-msg-template" className={LABEL_CLASS}>
            Template Pesan Pengajuan
          </label>
          <textarea
            id="agency-msg-template"
            rows={4}
            value={templateText}
            onChange={(e) => setTemplateText(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => copyText(templateText, 'tpl', 'Template pesan')}
            className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#C6B39A]" aria-hidden="true" />
            <span>Salin Template</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenModal({
                type: 'request-form',
                journalistId: modal.journalistId,
              })
            }
            className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ajukan via PressConnect</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenModal({
                type: 'event-form',
                journalistId: modal.journalistId,
              })
            }
            className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            <CalendarPlus
              className="w-3.5 h-3.5 text-[#C6B39A]"
              aria-hidden="true"
            />
            <span>Lanjut Jadwalkan Presscon</span>
          </button>
        </div>
      </div>
    );
  } else if (modal.type === 'request-form') {
    headingEyebrow = 'PRESSCONNECT · SATU PINTU';
    headingTitle = 'Pengajuan Kerja Sama Media';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      onSubmitRequest({
        jid: String(fd.get('jid') || ''),
        title: String(fd.get('title') || '').trim(),
        type: String(fd.get('type') || COOPERATION_TYPES[0]),
        org: String(fd.get('org') || profile).trim(),
        brief: String(fd.get('brief') || '').trim(),
      });
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="req-jid" className={LABEL_CLASS}>
            Jurnalis Tujuan
          </label>
          <select
            id="req-jid"
            name="jid"
            required
            defaultValue={modal.journalistId || journalists[0]?.id || ''}
            className={INPUT_CLASS}
          >
            {journalists.map((j) => (
              <option key={j.id} value={j.id} className="bg-[#280B0F]">
                {j.name} — {j.ph} ({j.desk})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="req-title" className={LABEL_CLASS}>
            Judul Kegiatan / Liputan
          </label>
          <input
            id="req-title"
            name="title"
            required
            maxLength={120}
            placeholder="Contoh: Press Conference Peluncuran Riset 2026"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="req-type" className={LABEL_CLASS}>
              Jenis Kerja Sama
            </label>
            <select
              id="req-type"
              name="type"
              defaultValue={COOPERATION_TYPES[0]}
              className={INPUT_CLASS}
            >
              {COOPERATION_TYPES.map((t) => (
                <option key={t} value={t} className="bg-[#280B0F]">
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="req-org" className={LABEL_CLASS}>
              Instansi / Organisasi
            </label>
            <input
              id="req-org"
              name="org"
              required
              defaultValue={profile}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="req-brief" className={LABEL_CLASS}>
            Brief Pengajuan & Narasumber
          </label>
          <textarea
            id="req-brief"
            name="brief"
            required
            rows={4}
            placeholder="Jelaskan sudut cerita, narasumber utama, dan target jadwal liputan..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kirim Pengajuan</span>
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'event-form') {
    const existingEvent = events.find((e) => e.id === modal.eventId);
    const linkedRequest = requests.find((r) => r.id === modal.requestId);
    headingEyebrow = 'MEDIA AGENDA · PENJADWALAN';
    headingTitle = existingEvent
      ? 'Ubah Jadwal Kegiatan Media'
      : 'Jadwalkan Presscon & Media Briefing';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      onSubmitEvent({
        id: existingEvent?.id,
        rid: modal.requestId || existingEvent?.rid,
        jid: String(fd.get('jid') || ''),
        title: String(fd.get('title') || '').trim(),
        date: String(fd.get('date') || formatIsoDate()),
        time: String(fd.get('time') || '10:00'),
        type: String(fd.get('type') || COOPERATION_TYPES[0]),
        place: String(fd.get('place') || '').trim(),
        note: String(fd.get('note') || '').trim(),
      });
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="evt-title" className={LABEL_CLASS}>
            Nama Kegiatan
          </label>
          <input
            id="evt-title"
            name="title"
            required
            defaultValue={existingEvent?.title || linkedRequest?.title || ''}
            placeholder="Contoh: Press Conference Peluncuran Program"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="evt-jid" className={LABEL_CLASS}>
            Jurnalis / Media Terkait
          </label>
          <select
            id="evt-jid"
            name="jid"
            defaultValue={
              existingEvent?.jid || modal.journalistId || linkedRequest?.jid || ''
            }
            className={INPUT_CLASS}
          >
            <option value="" className="bg-[#280B0F]">
              Belum memilih jurnalis spesifik
            </option>
            {journalists.map((j) => (
              <option key={j.id} value={j.id} className="bg-[#280B0F]">
                {j.name} — {j.ph}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="evt-date" className={LABEL_CLASS}>
              Tanggal
            </label>
            <input
              id="evt-date"
              name="date"
              type="date"
              required
              defaultValue={
                existingEvent?.date || modal.defaultDate || formatIsoDate()
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="evt-time" className={LABEL_CLASS}>
              Jam (WIB)
            </label>
            <input
              id="evt-time"
              name="time"
              type="time"
              required
              defaultValue={existingEvent?.time || '10:00'}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="evt-type" className={LABEL_CLASS}>
              Jenis Kegiatan
            </label>
            <select
              id="evt-type"
              name="type"
              defaultValue={
                existingEvent?.type || linkedRequest?.type || COOPERATION_TYPES[0]
              }
              className={INPUT_CLASS}
            >
              {COOPERATION_TYPES.map((t) => (
                <option key={t} value={t} className="bg-[#280B0F]">
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="evt-place" className={LABEL_CLASS}>
              Lokasi / Tautan Rapat
            </label>
            <input
              id="evt-place"
              name="place"
              required
              defaultValue={existingEvent?.place || ''}
              placeholder="Auditorium / Zoom Hybrid"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="evt-note" className={LABEL_CLASS}>
            Catatan & Brief Tambahan
          </label>
          <textarea
            id="evt-note"
            name="note"
            rows={3}
            defaultValue={existingEvent?.note || linkedRequest?.brief || ''}
            placeholder="Materi press kit, narasumber, atau protokol liputan..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            Simpan Jadwal
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'event-detail') {
    const ev = events.find((e) => e.id === modal.eventId);
    if (!ev) return null;
    const target = journalists.find((j) => j.id === ev.jid);
    headingEyebrow = `${ev.type.toUpperCase()} · DETAIL AGENDA`;
    headingTitle = ev.title;

    content = (
      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full font-mono-ui text-[11px] font-medium ${statusBadgeClass(ev.status)}`}
          >
            {ev.status}
          </span>
          <span className="font-mono-ui text-xs text-[#C6B39A]">
            {formatIdDate(ev.date)} · {ev.time} WIB
          </span>
        </div>

        <dl className="divide-y divide-[#C6B39A]/14 text-sm">
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#B09D87]">Lokasi</dt>
            <dd className="text-[#F5EFE6] text-right">{ev.place}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#B09D87]">Jurnalis & Media</dt>
            <dd className="text-[#E4D4BE] text-right">
              {target ? `${target.name} — ${target.ph}` : 'Belum ditentukan'}
            </dd>
          </div>
          <div className="py-2.5 space-y-1">
            <dt className="text-[#B09D87]">Catatan Koordinasi</dt>
            <dd className="text-[#D8CABB] leading-relaxed">
              {ev.note || 'Tidak ada catatan tambahan.'}
            </dd>
          </div>
        </dl>

        {ev.status === 'Menunggu konfirmasi' && (
          <div className="rounded-xl border border-[#C6B39A]/22 bg-[#23090D]/75 px-3.5 py-2.5 text-xs text-[#D4C6B5]">
            Konfirmasi kehadiran redaksi dapat disetujui melalui tab{' '}
            <span className="text-[#E4D4BE] font-semibold">Agensi (TMC)</span>.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {ev.status === 'Terkonfirmasi' && (
            <button
              type="button"
              onClick={() => onOpenModal({ type: 'eval-form', eventId: ev.id })}
              className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
            >
              Selesaikan &amp; Evaluasi
            </button>
          )}
          {ev.status !== 'Terlaksana' && ev.status !== 'Dibatalkan' && (
            <>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({
                    type: 'event-form',
                    eventId: ev.id,
                    journalistId: ev.jid,
                    requestId: ev.rid,
                  })
                }
                className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
              >
                Ubah Jadwal
              </button>
              <button
                type="button"
                onClick={() => onChangeEventStatus(ev.id, 'Dibatalkan')}
                className="px-4 py-2.5 rounded-full border border-[#C96E71]/40 bg-[#8D3A3C]/30 text-[#F8CFD0] text-xs font-medium hover:bg-[#8D3A3C]/50 transition-colors cursor-pointer"
              >
                Batalkan Agenda
              </button>
            </>
          )}
        </div>
      </div>
    );
  } else if (modal.type === 'eval-form') {
    const ev = events.find((e) => e.id === modal.eventId);
    if (!ev) return null;
    headingEyebrow = 'MEDIA CLIPPING & LOGBOOK';
    headingTitle = 'Evaluasi Hasil Liputan';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      onSubmitEvaluation(ev.id, {
        clip: String(fd.get('clip') || '').trim(),
        note: String(fd.get('note') || '').trim(),
      });
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-[#E4D4BE] font-medium">{ev.title}</p>

        <div>
          <label htmlFor="eval-clip" className={LABEL_CLASS}>
            Tautan Publikasi / Media Clipping (Opsional)
          </label>
          <input
            id="eval-clip"
            name="clip"
            type="url"
            placeholder="https://..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="eval-note" className={LABEL_CLASS}>
            Catatan Evaluasi & Tindak Lanjut
          </label>
          <textarea
            id="eval-note"
            name="note"
            required
            rows={4}
            placeholder="Ringkasan liputan tayang, respons redaksi, serta rencana kolaborasi lanjutan..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            Simpan ke Riwayat
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'journalist-form') {
    const existing = journalists.find((j) => j.id === modal.journalistId);
    headingEyebrow = 'DIREKTORI BUKU 3D';
    headingTitle = existing
      ? `Edit Dossier: ${existing.name}`
      : 'Tambah Profil Jurnalis Baru';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const rawMediaType = String(fd.get('mediaType') || 'TV & Online');
      const mediaType: 'TV & Online' | 'Online' | 'Cetak & Online' =
        rawMediaType === 'Online' || rawMediaType === 'Cetak & Online'
          ? rawMediaType
          : 'TV & Online';
      onSubmitJournalist(existing?.id, {
        name: String(fd.get('name') || '').trim(),
        ph: String(fd.get('ph') || '').trim(),
        desk: String(fd.get('desk') || WORKSPACE_DESKS[0]),
        role: String(fd.get('role') || 'Correspondent').trim(),
        city: String(fd.get('city') || 'Jakarta').trim(),
        summary: String(fd.get('summary') || '').trim(),
        pov: String(fd.get('pov') || '').trim(),
        mediaType,
        clipTitle: String(fd.get('clipTitle') || '').trim() || undefined,
        clipDate: String(fd.get('clipDate') || '') || undefined,
      });
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="jrn-name" className={LABEL_CLASS}>
              Nama Jurnalis
            </label>
            <input
              id="jrn-name"
              name="name"
              required
              defaultValue={existing?.name || ''}
              placeholder="Contoh: Arga Mahendra"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="jrn-ph" className={LABEL_CLASS}>
              Media / PH
            </label>
            <input
              id="jrn-ph"
              name="ph"
              required
              defaultValue={existing?.ph || ''}
              placeholder="KompasTV, Narasi TV, CNN..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="jrn-desk" className={LABEL_CLASS}>
              Bidang / Desk
            </label>
            <select
              id="jrn-desk"
              name="desk"
              defaultValue={existing?.desk || WORKSPACE_DESKS[0]}
              className={INPUT_CLASS}
            >
              {WORKSPACE_DESKS.map((d) => (
                <option key={d} value={d} className="bg-[#280B0F]">
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="jrn-role" className={LABEL_CLASS}>
              Jabatan Redaksi
            </label>
            <input
              id="jrn-role"
              name="role"
              defaultValue={existing?.role || 'Correspondent'}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="jrn-type" className={LABEL_CLASS}>
              Format Media
            </label>
            <select
              id="jrn-type"
              name="mediaType"
              defaultValue={existing?.mediaType || 'TV & Online'}
              className={INPUT_CLASS}
            >
              <option value="TV & Online" className="bg-[#280B0F]">
                TV &amp; Online
              </option>
              <option value="Online" className="bg-[#280B0F]">
                Online
              </option>
              <option value="Cetak & Online" className="bg-[#280B0F]">
                Cetak &amp; Online
              </option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="jrn-city" className={LABEL_CLASS}>
            Domisili Liputan
          </label>
          <input
            id="jrn-city"
            name="city"
            defaultValue={existing?.city || 'Jakarta'}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="jrn-summary" className={LABEL_CLASS}>
            Spesialisasi Editorial
          </label>
          <textarea
            id="jrn-summary"
            name="summary"
            required
            rows={2}
            defaultValue={existing?.summary || ''}
            placeholder="Fokus isu yang rutin diliput oleh jurnalis..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="jrn-pov" className={LABEL_CLASS}>
            Preferensi Liputan (POV)
          </label>
          <textarea
            id="jrn-pov"
            name="pov"
            required
            rows={2}
            defaultValue={existing?.pov || ''}
            placeholder="Misalnya: data riset, wawancara pakar, demo produk..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="jrn-clip" className={LABEL_CLASS}>
              Tambah Judul Portofolio (Opsional)
            </label>
            <input
              id="jrn-clip"
              name="clipTitle"
              placeholder="Judul artikel / liputan terbaru..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="jrn-clip-date" className={LABEL_CLASS}>
              Tanggal
            </label>
            <input
              id="jrn-clip-date"
              name="clipDate"
              type="date"
              defaultValue={formatIsoDate()}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            {existing ? 'Perbarui Dossier' : 'Simpan ke Rak 3D'}
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'note-form') {
    headingEyebrow = 'CATATAN KERJA';
    headingTitle = 'Tambah Catatan Media Relations';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const text = String(fd.get('text') || '').trim();
      if (text) onSubmitNote(text);
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="note-text" className={LABEL_CLASS}>
            Isi Catatan
          </label>
          <textarea
            id="note-text"
            name="text"
            required
            rows={4}
            placeholder="Contoh: Siapkan lembar data klarifikasi untuk Press Conference..."
            className={INPUT_CLASS}
          />
        </div>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            Simpan Catatan
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'agency-settings') {
    headingEyebrow = 'KONFIGURASI LIAISON';
    headingTitle = 'Pengaturan Kontak Agensi';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      onSaveAgency({
        name: String(fd.get('name') || agency.name).trim(),
        pic: String(fd.get('pic') || agency.pic).trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
      });
    };

    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="ag-name" className={LABEL_CLASS}>
              Nama Agensi Penyalur
            </label>
            <input
              id="ag-name"
              name="name"
              required
              defaultValue={agency.name}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="ag-pic" className={LABEL_CLASS}>
              PIC Liaison
            </label>
            <input
              id="ag-pic"
              name="pic"
              required
              defaultValue={agency.pic}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="ag-email" className={LABEL_CLASS}>
              Email Resmi
            </label>
            <input
              id="ag-email"
              name="email"
              type="email"
              defaultValue={agency.email}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="ag-phone" className={LABEL_CLASS}>
              WhatsApp Resmi
            </label>
            <input
              id="ag-phone"
              name="phone"
              type="tel"
              defaultValue={agency.phone}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Simpan Kontak</span>
          </button>
        </div>
      </form>
    );
  } else if (modal.type === 'profile-settings') {
    headingEyebrow = 'WORKSPACE PROFILE';
    headingTitle = 'Pengaturan Profil Pengguna';

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const next = String(fd.get('name') || '').trim();
      if (next) onSaveProfile(next);
    };

    content = (
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className={LABEL_CLASS}>
              Nama Pengguna / Tim Humas
            </label>
            <input
              id="prof-name"
              name="name"
              required
              maxLength={50}
              defaultValue={profile}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="pb-btn-secondary px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="pb-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
            >
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140407]/82 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-glass-card w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[28px] p-6 sm:p-7 text-[#F5EFE6]">
        <div className="flex items-start justify-between gap-4 pb-4">
          <div>
            <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
              {headingEyebrow}
            </p>
            <h2
              id="workspace-modal-title"
              className="font-modern font-bold text-xl sm:text-2xl tracking-[-0.02em] text-[#F5EFE6] mt-1"
            >
              {headingTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="pb-btn-secondary w-9 h-9 rounded-full inline-flex items-center justify-center text-[#D4C6B5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="pt-1">{content}</div>
      </div>
    </div>
  );
}
