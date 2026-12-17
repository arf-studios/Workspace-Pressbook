export type LightPreset = 'daylight' | 'warm' | 'dusk';

export type StageViewMode = 'featured' | 'shelf' | 'reader';

export type LogbookStatus = 'Terjadwal' | 'Selesai' | 'Ditindaklanjuti';

export interface CoverageEntry {
  id: string;
  date: string;
  format: string;
  title: string;
  note: string;
}

export interface DossierTheme {
  coverBg: string;
  coverFg: string;
  foil: string;
  clothAccent: string;
  glowTint: string;
}

export interface PortraitStyle {
  gender: 'male' | 'female';
  backdrop: string;
  accent: string;
  glasses?: boolean;
  scarf?: boolean;
  blazer: string;
}

export interface JournalistDossier {
  id: string;
  code: string;
  slug: string;
  name: string;
  ph: string;
  desk: string;
  role: string;
  city: string;
  experience: string;
  thickness: number;
  tags: string[];
  portrait: PortraitStyle;
  summary: string;
  theme: DossierTheme;
  coverage: CoverageEntry[];
}

export interface LogbookEntry {
  id: string;
  title: string;
  org: string;
  dossierId: string;
  target: string;
  location: string;
  date: string;
  time: string;
  status: LogbookStatus;
  brief: string;
  createdAt: string;
}

export const AGENCY_CONTACT = {
  pic: 'Nadia Kartika',
  role: 'Media Liaison Lead',
  whatsapp: '+62 811-9400-2026',
  email: 'desk@pressbook.id',
  hours: 'Senin–Sabtu · 08.00–20.00 WIB',
  office: 'Meja Koordinasi Redaksi PressBook, Jakarta Pusat',
};

export const INITIAL_DOSSIERS: JournalistDossier[] = [
  {
    id: 'jrn-01',
    code: 'PB-01',
    slug: 'raka-pratama',
    name: 'Raka Pratama',
    ph: 'KompasTV',
    desk: 'Politik & Kebijakan',
    role: 'Senior Political Correspondent',
    city: 'Jakarta',
    experience: '9 Tahun',
    thickness: 0.095,
    tags: ['#PolitikKebijakan', '#KompasTV', '#RegulasiPublik', '#Jakarta'],
    portrait: {
      gender: 'male',
      backdrop: '#2A3442',
      accent: '#D4B57E',
      glasses: true,
      blazer: '#192230',
    },
    theme: {
      coverBg: '#1E2D45',
      coverFg: '#F4EDE0',
      foil: '#D4B57E',
      clothAccent: '#2B4061',
      glowTint: 'rgba(197, 166, 106, 0.22)',
    },
    summary:
      'Meliput kebijakan publik, regulasi pendidikan tinggi, serta koordinasi lintas kementerian dengan format wawancara mendalam dan siaran langsung.',
    coverage: [
      {
        id: 'cov-01-1',
        date: '14 Feb 2026',
        format: 'Siaran Khusus',
        title: 'Evaluasi Tata Kelola Dana Riset Perguruan Tinggi Negeri',
        note: 'Liputan 12 menit bersama pimpinan rektorat dan Kemenristek.',
      },
      {
        id: 'cov-01-2',
        date: '28 Jan 2026',
        format: 'Laporan Lapangan',
        title: 'Peta Jalan Transparansi Pengadaan Digital Instansi Daerah',
        note: 'Analisis kebijakan lintas kementerian dan pemerintah daerah.',
      },
      {
        id: 'cov-01-3',
        date: '10 Jan 2026',
        format: 'Talkshow',
        title: 'Menakar Kesiapan Regulasi AI di Sektor Publik Indonesia',
        note: 'Panel diskusi bersama praktisi hukum teknologi.',
      },
    ],
  },
  {
    id: 'jrn-02',
    code: 'PB-02',
    slug: 'alya-saraswati',
    name: 'Alya Saraswati',
    ph: 'Tempo Media',
    desk: 'Pendidikan & Kampus',
    role: 'Investigative Education Reporter',
    city: 'Jakarta / Yogyakarta',
    experience: '7 Tahun',
    thickness: 0.11,
    tags: ['#PendidikanKampus', '#TempoMedia', '#HilirisasiRiset', '#Investigasi'],
    portrait: {
      gender: 'female',
      backdrop: '#313B2E',
      accent: '#DFC690',
      scarf: true,
      blazer: '#232C20',
    },
    theme: {
      coverBg: '#2E3B2B',
      coverFg: '#F3EFE6',
      foil: '#DFC690',
      clothAccent: '#42543D',
      glowTint: 'rgba(167, 139, 113, 0.24)',
    },
    summary:
      'Spesialis liputan ekosistem kampus, hilirisasi riset akademik, beasiswa internasional, dan akuntabilitas tata kelola lembaga pendidikan.',
    coverage: [
      {
        id: 'cov-02-1',
        date: '20 Feb 2026',
        format: 'Liputan Mendalam',
        title: 'Hilirisasi Riset Kampus: Mengapa Hanya 12% Menembus Industri?',
        note: 'Investigasi kolaborasi 8 laboratorium universitas negeri.',
      },
      {
        id: 'cov-02-2',
        date: '02 Feb 2026',
        format: 'Artikel Feature',
        title: 'Model Inkubator Startup Mahasiswa di Kampus Vokasi',
        note: 'Profil 5 program kewirausahaan kampus unggulan.',
      },
      {
        id: 'cov-02-3',
        date: '18 Des 2025',
        format: 'Podcast Redaksi',
        title: 'Masa Depan Kurikulum Adaptif di Era Otomasi',
        note: 'Wawancara eksklusif pimpinan perguruan tinggi.',
      },
    ],
  },
  {
    id: 'jrn-03',
    code: 'PB-03',
    slug: 'dimas-wijaya',
    name: 'Dimas Wijaya',
    ph: 'Katadata',
    desk: 'Ekonomi & Bisnis',
    role: 'Data & Macroeconomy Journalist',
    city: 'Jakarta',
    experience: '6 Tahun',
    thickness: 0.082,
    tags: ['#EkonomiBisnis', '#Katadata', '#JurnalismeData', '#ESG'],
    portrait: {
      gender: 'male',
      backdrop: '#4B3427',
      accent: '#E6C78E',
      blazer: '#2B1F19',
    },
    theme: {
      coverBg: '#5C3926',
      coverFg: '#F5EFE5',
      foil: '#E6C78E',
      clothAccent: '#784C34',
      glowTint: 'rgba(186, 135, 92, 0.25)',
    },
    summary:
      'Mengolah data makroekonomi, laporan ESG korporasi, dan tren pendanaan industri kreatif menjadi jurnalisme visual berbasis data.',
    coverage: [
      {
        id: 'cov-03-1',
        date: '22 Feb 2026',
        format: 'Infografis & Riset',
        title: 'Proyeksi Investasi Hijau & Transisi Energi Korporasi 2026',
        note: 'Berbasis analisis laporan keuangan 40 emiten nasional.',
      },
      {
        id: 'cov-03-2',
        date: '05 Feb 2026',
        format: 'Artikel Analisis',
        title: 'Dampak Efisiensi Rantai Pasok pada Margin UMKM Manufaktur',
        note: 'Studi kasus klaster industri Jawa Barat.',
      },
    ],
  },
  {
    id: 'jrn-04',
    code: 'PB-04',
    slug: 'clara-kusuma',
    name: 'Clara Kusuma',
    ph: 'Tech in Asia ID',
    desk: 'Teknologi & Startup',
    role: 'Tech & Venture Beat Reporter',
    city: 'Jakarta / Bandung',
    experience: '5 Tahun',
    thickness: 0.074,
    tags: ['#TeknologiStartup', '#TechInAsia', '#VentureBeat', '#AI'],
    portrait: {
      gender: 'female',
      backdrop: '#442430',
      accent: '#E5BC9A',
      glasses: true,
      blazer: '#26141C',
    },
    theme: {
      coverBg: '#47202E',
      coverFg: '#F5E7EB',
      foil: '#E5BC9A',
      clothAccent: '#632E41',
      glowTint: 'rgba(176, 122, 110, 0.24)',
    },
    summary:
      'Meliput pendanaan startup B2B, transformasi kecerdasan buatan di perusahaan lokal, serta peluncuran produk teknologi.',
    coverage: [
      {
        id: 'cov-04-1',
        date: '25 Feb 2026',
        format: 'Eksklusif',
        title: 'Bagaimana SaaS Lokal Bertahan dengan Model Profitabilitas Ramping',
        note: 'Wawancara mendalam bersama 6 founder seri A–B.',
      },
      {
        id: 'cov-04-2',
        date: '11 Feb 2026',
        format: 'Product Spotlight',
        title: 'Adopsi AI Agent di Layanan Pelanggan Perbankan Indonesia',
        note: 'Uji coba langsung implementasi sistem di bank nasional.',
      },
      {
        id: 'cov-04-3',
        date: '19 Jan 2026',
        format: 'Laporan Khusus',
        title: 'Peta Talenta Engineering Lulusan Kampus Teknologi 2026',
        note: 'Survei rekrutmen 120 perusahaan teknologi.',
      },
    ],
  },
  {
    id: 'jrn-05',
    code: 'PB-05',
    slug: 'bagas-mahendra',
    name: 'Bagas Mahendra',
    ph: 'Narasi TV',
    desk: 'Budaya & Gaya Hidup',
    role: 'Documentary Producer & Host',
    city: 'Bandung',
    experience: '8 Tahun',
    thickness: 0.105,
    tags: ['#BudayaGayaHidup', '#NarasiTV', '#Dokumenter', '#Bandung'],
    portrait: {
      gender: 'male',
      backdrop: '#283844',
      accent: '#D6BC88',
      blazer: '#1B252E',
    },
    theme: {
      coverBg: '#263845',
      coverFg: '#EFF2F5',
      foil: '#D6BC88',
      clothAccent: '#385061',
      glowTint: 'rgba(167, 152, 128, 0.22)',
    },
    summary:
      'Memproduksi dokumenter pendek bertema komunitas urban, arsitektur publik, seni kontemporer, serta ruang budaya kampus.',
    coverage: [
      {
        id: 'cov-05-1',
        date: '17 Feb 2026',
        format: 'Mini Dokumenter',
        title: 'Ruang Ketiga Anak Muda: Dari Perpustakaan Hingga Kolektif Musik',
        note: 'Produksi video sinematik berdurasi 14 menit.',
      },
      {
        id: 'cov-05-2',
        date: '29 Jan 2026',
        format: 'Video Essay',
        title: 'Revitalisasi Kawasan Cagar Budaya untuk Ekonomi Kreatif',
        note: 'Liputan lintas kota Bandung–Semarang.',
      },
    ],
  },
  {
    id: 'jrn-06',
    code: 'PB-06',
    slug: 'sinta-dewi',
    name: 'Sinta Dewi',
    ph: 'CNN Indonesia',
    desk: 'Ekonomi & Bisnis',
    role: 'Corporate & Market Anchor',
    city: 'Jakarta',
    experience: '10 Tahun',
    thickness: 0.118,
    tags: ['#EkonomiBisnis', '#CNNIndonesia', '#PasarModal', '#Korporasi'],
    portrait: {
      gender: 'female',
      backdrop: '#2A2723',
      accent: '#DEC184',
      blazer: '#171513',
    },
    theme: {
      coverBg: '#1D1B18',
      coverFg: '#F4F0E8',
      foil: '#DEC184',
      clothAccent: '#302C27',
      glowTint: 'rgba(201, 184, 160, 0.22)',
    },
    summary:
      'Membawakan berita pasar modal, aksi korporasi, konferensi pers BUMN, dan wawancara langsung para pimpinan industri.',
    coverage: [
      {
        id: 'cov-06-1',
        date: '24 Feb 2026',
        format: 'Live Interview',
        title: 'Strategi Ekspansi Regional Perusahaan Logistik Nasional',
        note: 'Siaran langsung segmen utama berita bisnis.',
      },
      {
        id: 'cov-06-2',
        date: '08 Feb 2026',
        format: 'Berita Utama',
        title: 'Konsolidasi Perbankan Digital dan Perlindungan Konsumen',
        note: 'Melibatkan narasumber OJK dan asosiasi industri.',
      },
    ],
  },
  {
    id: 'jrn-07',
    code: 'PB-07',
    slug: 'farhan-hakim',
    name: 'Farhan Hakim',
    ph: 'Tirto.id',
    desk: 'Teknologi & Startup',
    role: 'Digital Culture & Privacy Writer',
    city: 'Yogyakarta',
    experience: '6 Tahun',
    thickness: 0.088,
    tags: ['#TeknologiStartup', '#TirtoID', '#KeamananSiber', '#Yogyakarta'],
    portrait: {
      gender: 'male',
      backdrop: '#342F3D',
      accent: '#DFC994',
      glasses: true,
      blazer: '#211E28',
    },
    theme: {
      coverBg: '#332E3D',
      coverFg: '#F2EFE9',
      foil: '#DFC994',
      clothAccent: '#484157',
      glowTint: 'rgba(181, 155, 126, 0.22)',
    },
    summary:
      'Menulis laporan mendalam tentang keamanan siber, privasi data warga, serta dampak sosial platform digital di institusi.',
    coverage: [
      {
        id: 'cov-07-1',
        date: '19 Feb 2026',
        format: 'Deep Dive',
        title: 'Audit Kesiapan Perlindungan Data Pribadi di Lembaga Pendidikan',
        note: 'Mengulas kepatuhan UU PDP di 15 institusi pendidikan.',
      },
      {
        id: 'cov-07-2',
        date: '03 Feb 2026',
        format: 'Artikel',
        title: 'Ekosistem Open Source Lokal yang Menggerakkan Infrastruktur Publik',
        note: 'Profil kontributor perangkat lunak terbuka Indonesia.',
      },
    ],
  },
  {
    id: 'jrn-08',
    code: 'PB-08',
    slug: 'nadia-putri',
    name: 'Nadia Putri',
    ph: 'Detik Network',
    desk: 'Pendidikan & Kampus',
    role: 'Campus & Youth Lifestyle Editor',
    city: 'Surabaya',
    experience: '5 Tahun',
    thickness: 0.078,
    tags: ['#PendidikanKampus', '#DetikNetwork', '#InovasiMahasiswa', '#Surabaya'],
    portrait: {
      gender: 'female',
      backdrop: '#44452E',
      accent: '#E8DC9E',
      scarf: true,
      blazer: '#2E2F20',
    },
    theme: {
      coverBg: '#4C4D31',
      coverFg: '#F6F4EC',
      foil: '#E8DC9E',
      clothAccent: '#636541',
      glowTint: 'rgba(191, 175, 118, 0.22)',
    },
    summary:
      'Aktif meliput agenda kemahasiswaan, festival inovasi daerah, pengabdian masyarakat, dan rilis resmi kampus secara cepat.',
    coverage: [
      {
        id: 'cov-08-1',
        date: '26 Feb 2026',
        format: 'Artikel Cepat',
        title: 'Tim Robotik Mahasiswa Jatim Raih Penghargaan Inovasi Regional',
        note: 'Rilis liputan dilengkapi galeri foto lapangan.',
      },
      {
        id: 'cov-08-2',
        date: '12 Feb 2026',
        format: 'Liputan Acara',
        title: 'Forum Humas Perguruan Tinggi Bahas Mitigasi Krisis Digital',
        note: 'Wawancara bersama 4 narasumber utama.',
      },
    ],
  },
];

export const INITIAL_LOGBOOK_ENTRIES: LogbookEntry[] = [
  {
    id: 'LOG-2601',
    title: 'Konferensi Pers Peluncuran Riset Nasional 2026',
    org: 'Humas Universitas Nusantara',
    dossierId: 'jrn-02',
    target: 'Alya Saraswati (Tempo Media)',
    location: 'Auditorium Rektorat & Zoom Hybrid',
    date: '2026-12-14',
    time: '10:00',
    status: 'Terjadwal',
    brief:
      'Paparan hasil hilirisasi 14 paten laboratorium bersama Wakil Rektor Riset dan mitra industri nasional.',
    createdAt: '2026-12-06T09:00:00Z',
  },
  {
    id: 'LOG-2602',
    title: 'Media Briefing Transparansi Layanan Digital Publik',
    org: 'Biro Komunikasi Kementerian Terkait',
    dossierId: 'jrn-01',
    target: 'Raka Pratama (KompasTV)',
    location: 'Ruang Pers Lantai 3, Jakarta Pusat',
    date: '2026-12-11',
    time: '14:00',
    status: 'Ditindaklanjuti',
    brief:
      'Sesi tanya jawab langsung terkait peta jalan interoperabilitas data antar instansi daerah.',
    createdAt: '2026-12-04T14:20:00Z',
  },
  {
    id: 'LOG-2603',
    title: 'Rilis Laporan Tahunan Investasi Hijau & ESG Korporasi',
    org: 'Katalis PR Consultancy',
    dossierId: 'jrn-03',
    target: 'Dimas Wijaya (Katadata)',
    location: 'Ballroom SCBD Tower B',
    date: '2026-12-02',
    time: '09:30',
    status: 'Selesai',
    brief:
      'Distribusi data sheet keuangan hijau dan wawancara one-on-one bersama Direktur Keberlanjutan.',
    createdAt: '2026-11-28T11:10:00Z',
  },
];
