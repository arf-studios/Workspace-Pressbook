import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIA_LOG_BOOKS,
  buildMediaLogBooksFromJournalists,
} from '../data/mediaLogBooks';
import {
  buildCalendarMonthGrid,
  buildNewWorkspaceJournalist,
  createInitialWorkspaceState,
  formatWorkspaceHistoryCsv,
  sanitizeHttpUrl,
  scoreJournalistMatches,
} from './workspace';

test('MEDIA_LOG_BOOKS provides 16 flagship media books with 5 journalists each (80 total)', () => {
  assert.equal(MEDIA_LOG_BOOKS.length, 16);
  assert.deepEqual(
    MEDIA_LOG_BOOKS.map((b) => b.name),
    [
      'Kompas TV',
      'Narasi',
      'CNN Indonesia',
      'Detik.com',
      'Metro TV',
      'tvOne',
      'Tempo',
      'ANTARA',
      'Kompas.com',
      'Kumparan',
      'CNBC Indonesia',
      'Liputan6.com',
      'IDN Times',
      'Tirto.id',
      'Katadata',
      'The Jakarta Post',
    ],
  );
  for (const book of MEDIA_LOG_BOOKS) {
    assert.equal(
      book.journalists.length,
      5,
      `${book.name} should have 5 journalists`,
    );
  }

  const state = createInitialWorkspaceState('2026-12-16');
  assert.equal(state.journalists.length, 80);

  const extra = buildNewWorkspaceJournalist(state.journalists.length, {
    name: 'Rendra Saputra',
    ph: 'Narasi',
    desk: 'Teknologi & Startup',
    role: 'Tech Producer',
    city: 'Jakarta',
    summary: 'Meliput inovasi AI lokal.',
    pov: 'Demo produk langsung.',
    mediaType: 'TV & Online',
  });
  const grouped = buildMediaLogBooksFromJournalists([
    ...state.journalists,
    extra,
  ]);
  const narasiBook = grouped.find((b) => b.id === 'narasi');
  assert.equal(narasiBook?.journalists.length, 6);
});

test('scoreJournalistMatches ranks journalists by keyword relevance and respects desk/media filters', () => {
  const state = createInitialWorkspaceState('2026-12-16');

  const results = scoreJournalistMatches(state.journalists, {
    desk: 'Semua',
    media: '',
    brief: 'hilirisasi riset kampus beasiswa',
  });
  assert.ok(results.length > 0);
  assert.equal(results[0].journalist.name, 'Alya Saraswati');
  assert.ok(results[0].matchedTerms.includes('riset'));

  const filtered = scoreJournalistMatches(state.journalists, {
    desk: 'Teknologi & Startup',
    media: '',
    brief: '',
  });
  assert.ok(filtered.length >= 2);
  assert.ok(filtered.every((r) => r.journalist.desk === 'Teknologi & Startup'));
});

test('buildCalendarMonthGrid aligns Monday-first cells accurately for July 2026', () => {
  // July 1, 2026 is a Wednesday -> 2 leading blank cells (Mon, Tue) + 31 days = 33 cells
  const cells = buildCalendarMonthGrid(2026, 6);
  assert.equal(cells.length, 33);
  assert.equal(cells[0].isoDate, null);
  assert.equal(cells[1].isoDate, null);
  assert.equal(cells[2].isoDate, '2026-07-01');
  assert.equal(cells[2].dayNumber, 1);
  assert.equal(cells[32].isoDate, '2026-07-31');
});

test('sanitizeHttpUrl allows only http/https links and blocks javascript/data protocols', () => {
  assert.equal(sanitizeHttpUrl('https://kompas.tv/berita'), 'https://kompas.tv/berita');
  assert.equal(sanitizeHttpUrl('http://narasi.tv'), 'http://narasi.tv/');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('data:text/html,hi'), '');
  assert.equal(sanitizeHttpUrl('not-a-url'), '');
});

test('formatWorkspaceHistoryCsv escapes quotes and neutralizes spreadsheet formula prefixes', () => {
  const csv = formatWorkspaceHistoryCsv([
    {
      id: 'h-1',
      title: '=HYPERLINK("evil")',
      media: 'KompasTV, "Live"',
      date: '2026-12-10',
      status: 'Terlaksana',
      clip: 'https://kompas.tv',
      note: '+Summary ok',
    },
  ]);
  assert.ok(csv.startsWith('\ufeff'));
  assert.ok(csv.includes(`"'=HYPERLINK(""evil"")"`));
  assert.ok(csv.includes(`"KompasTV, ""Live"""`));
  assert.ok(csv.includes(`"'+Summary ok"`));
});
