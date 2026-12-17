import { useEffect, useMemo, useRef, useState } from 'react';
import type { MediaBookId, MediaLogBook } from '../data/mediaLogBooks';

interface MediaBookshelfGridProps {
  books: readonly MediaLogBook[];
  selectedBookId: MediaBookId;
  reducedMotion?: boolean;
  onSelectBook: (bookId: MediaBookId) => void;
}

function getTitleSizeClass(name: string): string {
  if (name.length >= 15) return 'text-[16px] sm:text-[18px] leading-[1.18]';
  if (name.length >= 11) return 'text-[17px] sm:text-[20px] leading-[1.15]';
  return 'text-[19px] sm:text-[23px] leading-[1.12]';
}

function splitEditorialTitle(name: string): string[] {
  const words = name.split(' ');
  if (words.length >= 2) return words;
  return [name];
}

export function MediaBookshelfGrid({
  books,
  selectedBookId,
  reducedMotion = false,
  onSelectBook,
}: MediaBookshelfGridProps) {
  const [openingBookId, setOpeningBookId] = useState<MediaBookId | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const handleBookClick = (bookId: MediaBookId) => {
    if (openingBookId) return;
    if (reducedMotion) {
      onSelectBook(bookId);
      return;
    }
    setOpeningBookId(bookId);
    openTimerRef.current = window.setTimeout(() => {
      setOpeningBookId(null);
      onSelectBook(bookId);
    }, 360);
  };

  // Group books into tidy rows of 4 per wooden shelf (matches user reference visual)
  const shelfRows = useMemo(() => {
    const rows: MediaLogBook[][] = [];
    for (let i = 0; i < books.length; i += 4) {
      rows.push(books.slice(i, i + 4));
    }
    return rows;
  }, [books]);

  const isTransitioning = openingBookId !== null;

  return (
    <div
      data-testid="ws-tiered-bookshelf"
      data-opening-book={openingBookId || ''}
      className="space-y-10 sm:space-y-12 py-2"
    >
      {shelfRows.map((row, rowIdx) => (
        <div
          key={`shelf-row-${rowIdx}`}
          data-testid={`ws-shelf-row-${rowIdx + 1}`}
          className="relative"
        >
          {/* Books standing flush on the wooden shelf plank */}
          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-x-5 sm:gap-x-8 gap-y-4 md:gap-y-0 px-3 sm:px-6 items-end"
            style={{ perspective: '1100px' }}
          >
            {row.map((book, bookIdx) => {
              const isSelected = book.id === selectedBookId;
              const isOpeningThis = openingBookId === book.id;
              const isReceding = isTransitioning && !isOpeningThis;
              const titleLines = splitEditorialTitle(book.name);

              return (
                <div key={book.id} className="contents">
                  <div
                    className={`flex flex-col items-center group transition-all duration-300 ease-out ${
                      isOpeningThis
                        ? 'relative z-30'
                        : isReceding
                          ? 'pointer-events-none'
                          : ''
                    }`}
                    style={{
                      transform: isOpeningThis
                        ? 'translateY(-18px) scale(1.12)'
                        : isReceding
                          ? 'translateY(10px) scale(0.88)'
                          : undefined,
                      opacity: isReceding ? 0 : 1,
                      filter: isReceding ? 'blur(2px)' : undefined,
                      transitionDuration: isOpeningThis ? '340ms' : '320ms',
                    }}
                  >
                    <button
                      type="button"
                      data-testid={`ws-shelf-book-${book.id}`}
                      onClick={() => handleBookClick(book.id)}
                      aria-label={`Buka Log Book Media ${book.name}, ${book.journalists.length} jurnalis, ${book.mediaCategory}`}
                      className={`relative w-full max-w-[188px] aspect-[0.71] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4D4BE] focus-visible:ring-offset-4 focus-visible:ring-offset-[#280B0F] transition-transform duration-300 ease-out hover:-translate-y-2.5 ${
                        isSelected && !isTransitioning ? '-translate-y-1.5' : ''
                      }`}
                    >
                      {/* Cream stacked archival page edges peeking on bottom & right */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 translate-x-[5px] translate-y-[7px] rounded-[5px] bg-[#E8DFCE] shadow-[0_12px_24px_rgba(12,3,5,0.52)] border border-[#BFAE93]/60"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(180deg, rgba(112,92,68,0.16) 0px, rgba(112,92,68,0.16) 1px, transparent 1px, transparent 3px)',
                        }}
                      />

                      {/* Hardcover Cloth Front Board (pivots open from spine when clicked) */}
                      <span
                        className={`relative block w-full h-full rounded-[5px] overflow-hidden border transition-all duration-300 origin-left ${
                          isOpeningThis
                            ? 'border-[#E6CFA2] shadow-[0_26px_54px_rgba(0,0,0,0.78)]'
                            : isSelected
                              ? 'border-[#E6CFA2]/80 shadow-[0_14px_30px_rgba(10,2,4,0.62)]'
                              : 'border-white/10 shadow-[0_10px_22px_rgba(10,2,4,0.48)] group-hover:shadow-[0_18px_34px_rgba(10,2,4,0.68)]'
                        }`}
                        style={{
                          background: `linear-gradient(145deg, ${book.theme.coverBg} 0%, ${book.theme.coverBg} 72%, ${book.theme.clothAccent} 100%)`,
                          transform: isOpeningThis
                            ? 'rotateY(-26deg)'
                            : undefined,
                        }}
                      >
                        {/* Classic Left Spine Band & Hinge Groove */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-[12%]"
                          style={{
                            backgroundColor: book.theme.clothAccent,
                            boxShadow:
                              'inset -2px 0 4px rgba(0,0,0,0.42), 2px 0 3px rgba(255,255,255,0.08)',
                          }}
                        />

                        {/* Subtle Cloth Micro-Sheen */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none opacity-25"
                          style={{
                            background:
                              'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.22) 100%)',
                          }}
                        />

                        {/* Editorial Gold Frame Inner Cover Content */}
                        <span className="relative z-10 flex flex-col justify-between h-full pl-[18%] pr-[8.5%] py-[8.5%]">
                          <span
                            className="flex flex-col justify-between items-center text-center h-full px-2.5 py-3.5 border"
                            style={{
                              borderColor: `${book.theme.foil}C8`,
                            }}
                          >
                            {/* Top: PRESSBOOK + Classic Double Gold Hairlines */}
                            <span className="w-full flex flex-col items-center">
                              <span
                                className="font-mono-ui text-[8px] sm:text-[9px] tracking-[0.22em] uppercase"
                                style={{ color: book.theme.foil }}
                              >
                                PRESSBOOK
                              </span>
                              <span
                                aria-hidden="true"
                                className="mt-2.5 h-[1px] w-14 opacity-75"
                                style={{ backgroundColor: book.theme.foil }}
                              />
                              <span
                                aria-hidden="true"
                                className="mt-1 h-[1px] w-7 opacity-60"
                                style={{ backgroundColor: book.theme.foil }}
                              />
                            </span>

                            {/* Center: Classic Bold Serif Media Title */}
                            <span
                              className={`font-display font-bold tracking-[-0.01em] px-0.5 ${getTitleSizeClass(book.name)}`}
                              style={{ color: book.theme.coverFg }}
                            >
                              {titleLines.map((line, i) => (
                                <span
                                  key={`${book.id}-l-${i}`}
                                  className="block"
                                >
                                  {line}
                                </span>
                              ))}
                            </span>

                            {/* Bottom: Gold Hairline + MEDIA DIRECTORY + Journalist Count */}
                            <span className="w-full flex flex-col items-center">
                              <span
                                aria-hidden="true"
                                className="mb-2 h-[1px] w-14 opacity-75"
                                style={{ backgroundColor: book.theme.foil }}
                              />
                              <span
                                className="font-mono-ui text-[7.5px] sm:text-[8.5px] tracking-[0.14em] uppercase"
                                style={{ color: book.theme.foil }}
                              >
                                MEDIA DIRECTORY
                              </span>
                              <span className="font-mono-ui text-[8px] text-[#F8F4EC]/75 mt-1 tabular-nums">
                                {book.journalists.length} Jurnalis
                              </span>
                            </span>
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>

                  {/* Mobile-only wooden shelf plank after the 2nd book in a 4-book row */}
                  {bookIdx === 1 && row.length > 2 && (
                    <div
                      aria-hidden="true"
                      className="col-span-2 md:hidden relative -mx-3 mb-4 select-none transition-all duration-300"
                      style={{
                        opacity: isTransitioning ? 0 : 1,
                        transform: isTransitioning
                          ? 'scale(0.95) translateY(8px)'
                          : undefined,
                      }}
                    >
                      <div
                        className="h-[11px] w-full rounded-[3px] shadow-[0_8px_18px_rgba(8,2,4,0.65)]"
                        style={{
                          background:
                            'linear-gradient(180deg, #C9AF89 0%, #A98B63 32%, #866A47 78%, #6D5436 100%)',
                        }}
                      />
                      <div className="flex items-start justify-between px-6">
                        <span className="block w-5 h-[7px] rounded-b-[2px] bg-[#6B5235] shadow-md" />
                        <span className="block w-5 h-[7px] rounded-b-[2px] bg-[#6B5235] shadow-md" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Warm Wooden Shelf Plank with Twin Support Brackets (Recedes & Fades when opening) */}
          <div
            aria-hidden="true"
            className="relative mt-[8px] select-none transition-all duration-300"
            style={{
              opacity: isTransitioning ? 0 : 1,
              transform: isTransitioning
                ? 'scale(0.95) translateY(8px)'
                : undefined,
            }}
          >
            {/* Shelf Top Edge Highlight + Wood Plank Body */}
            <div
              className="h-[11px] sm:h-[13px] w-full rounded-[3px] shadow-[0_8px_18px_rgba(8,2,4,0.65)]"
              style={{
                background:
                  'linear-gradient(180deg, #C9AF89 0%, #A98B63 32%, #866A47 78%, #6D5436 100%)',
              }}
            />
            {/* Twin Wooden Brackets */}
            <div className="flex items-start justify-between px-6 sm:px-10">
              <span className="block w-5 sm:w-6 h-[7px] rounded-b-[2px] bg-[#6B5235] shadow-md" />
              <span className="block w-5 sm:w-6 h-[7px] rounded-b-[2px] bg-[#6B5235] shadow-md" />
            </div>
          </div>

          {/* Clean Unboxed Quiet Row Metadata Under Shelf (Focus & Media Category) */}
          <div
            className="hidden md:grid md:grid-cols-4 gap-x-8 px-6 pt-2.5 transition-opacity duration-300"
            style={{ opacity: isTransitioning ? 0 : 1 }}
          >
            {row.map((book) => (
              <div
                key={`meta-${book.id}`}
                className="text-center min-w-0 px-1"
              >
                <p className="font-mono-ui text-[10px] text-[#C6B39A] truncate">
                  {book.mediaCategory} · {book.journalists.length} Jurnalis
                </p>
                <p className="text-[11px] text-[#B09D87]/85 truncate mt-0.5">
                  {book.focus}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}

      <p
        className="text-center font-mono-ui text-[10px] tracking-[0.06em] text-[#A99682] pt-2 transition-opacity duration-300"
        style={{ opacity: isTransitioning ? 0 : 1 }}
      >
        Konsep visual rak buku digital PressBook · Klik buku mana saja untuk
        membuka 5 profil jurnalis &amp; riwayat liputan secara 3D.
      </p>
    </div>
  );
}
