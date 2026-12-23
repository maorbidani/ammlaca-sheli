import {
  ArrowRight,
  Edit3,
  FileText,
  Save,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { GeneralNote, PriceQuote } from '../types';
import { formatShekels } from '../utils/scheduleHelpers';

type ReminderCategory = 'notes' | 'quotes' | null;

interface RemindersPanelProps {
  notes: GeneralNote[];
  quotes: PriceQuote[];
  onSaveNote: (text: string, editingId?: string) => void;
  onDeleteNote: (id: string) => void;
  onSaveQuote: (
    payload: { clientName: string; requestDetails: string; quotedPrice: number },
    editingId?: string
  ) => void;
  onDeleteQuote: (id: string) => void;
  onDirtyChange: (isDirty: boolean) => void;
  onGuardAction: (action: () => void) => void;
}

function formatDateTimeHe(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
}

export function RemindersPanel({
  notes,
  quotes,
  onSaveNote,
  onDeleteNote,
  onSaveQuote,
  onDeleteQuote,
  onDirtyChange,
  onGuardAction,
}: RemindersPanelProps) {
  const [activeCategory, setActiveCategory] = useState<ReminderCategory>(null);

  // General Notes form state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);

  // Price Quotes form state
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [requestDetails, setRequestDetails] = useState('');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [quoteError, setQuoteError] = useState('');
  const [confirmDeleteQuoteId, setConfirmDeleteQuoteId] = useState<string | null>(null);

  const originalNoteText = editingNoteId
    ? notes.find((n) => n.id === editingNoteId)?.text ?? ''
    : '';
  const isNoteDirty =
    activeCategory === 'notes' &&
    (editingNoteId ? noteText !== originalNoteText : noteText.trim().length > 0);

  const originalQuote = editingQuoteId
    ? quotes.find((q) => q.id === editingQuoteId)
    : undefined;
  const isQuoteDirty =
    activeCategory === 'quotes' &&
    (originalQuote
      ? clientName !== originalQuote.clientName ||
        requestDetails !== originalQuote.requestDetails ||
        quotedPrice !== String(originalQuote.quotedPrice)
      : clientName.trim().length > 0 ||
        requestDetails.trim().length > 0 ||
        quotedPrice.trim().length > 0);

  const isDirty = isNoteDirty || isQuoteDirty;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  // Ensure dirty flag clears cleanly when leaving the Reminders panel
  useEffect(() => {
    return () => {
      onDirtyChange(false);
    };
  }, [onDirtyChange]);

  // Extra safeguard if user closes or refreshes the browser tab with unsaved text
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const resetNoteForm = () => {
    setEditingNoteId(null);
    setNoteText('');
    setNoteError('');
    setConfirmDeleteNoteId(null);
  };

  const resetQuoteForm = () => {
    setEditingQuoteId(null);
    setClientName('');
    setRequestDetails('');
    setQuotedPrice('');
    setQuoteError('');
    setConfirmDeleteQuoteId(null);
  };

  const handleSelectCategory = (next: ReminderCategory) => {
    if (next === activeCategory) return;
    onGuardAction(() => {
      resetNoteForm();
      resetQuoteForm();
      setActiveCategory(next);
    });
  };

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = noteText.trim();
    if (!cleaned) {
      setNoteError('יש להזין טקסט להודעה לפני השמירה.');
      return;
    }
    onSaveNote(cleaned, editingNoteId || undefined);
    resetNoteForm();
  };

  const handleStartEditNote = (note: GeneralNote) => {
    if (editingNoteId === note.id) return;
    onGuardAction(() => {
      setConfirmDeleteNoteId(null);
      setNoteError('');
      setEditingNoteId(note.id);
      setNoteText(note.text);
    });
  };

  const handleCancelEditNote = () => {
    onGuardAction(() => {
      resetNoteForm();
    });
  };

  const handleRequestDeleteNote = (id: string) => {
    onGuardAction(() => {
      setConfirmDeleteNoteId(id);
    });
  };

  const handleConfirmDeleteNote = (id: string) => {
    onDeleteNote(id);
    if (editingNoteId === id) {
      resetNoteForm();
    } else {
      setConfirmDeleteNoteId(null);
    }
  };

  const handleSubmitQuote = (e: FormEvent) => {
    e.preventDefault();
    const cleanedClient = clientName.trim();
    const cleanedRequest = requestDetails.trim();
    const numericPrice = Number(quotedPrice);

    if (!cleanedClient || !cleanedRequest || quotedPrice.trim() === '') {
      setQuoteError('יש למלא שם לקוח, מה ביקש והצעת מחיר.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setQuoteError('יש להזין סכום הצעת מחיר תקין (0 ומעלה).');
      return;
    }

    onSaveQuote(
      {
        clientName: cleanedClient,
        requestDetails: cleanedRequest,
        quotedPrice: numericPrice,
      },
      editingQuoteId || undefined
    );
    resetQuoteForm();
  };

  const handleStartEditQuote = (quote: PriceQuote) => {
    if (editingQuoteId === quote.id) return;
    onGuardAction(() => {
      setConfirmDeleteQuoteId(null);
      setQuoteError('');
      setEditingQuoteId(quote.id);
      setClientName(quote.clientName);
      setRequestDetails(quote.requestDetails);
      setQuotedPrice(String(quote.quotedPrice));
    });
  };

  const handleCancelEditQuote = () => {
    onGuardAction(() => {
      resetQuoteForm();
    });
  };

  const handleRequestDeleteQuote = (id: string) => {
    onGuardAction(() => {
      setConfirmDeleteQuoteId(id);
    });
  };

  const handleConfirmDeleteQuote = (id: string) => {
    onDeleteQuote(id);
    if (editingQuoteId === id) {
      resetQuoteForm();
    } else {
      setConfirmDeleteQuoteId(null);
    }
  };

  const sortedNotes = [...notes].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const sortedQuotes = [...quotes].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );

  // Initial view when pressing "תזכורות": show ONLY the 2 prominent category buttons
  if (activeCategory === null) {
    return (
      <section aria-label="קטגוריות תזכורות" className="space-y-4">
        <div className="bg-white border border-[#CBD5CE] rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#111C16]">
              תזכורות
            </h2>
            <p className="text-sm text-[#3F4D44]">
              בחרי את הקטגוריה שברצונך לפתוח — יוצג במסך רק מה שבחרת.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleSelectCategory('notes')}
              className="group p-6 rounded-2xl border-2 border-[#CBD5CE] hover:border-[#0F764A] bg-[#F4F7F2] hover:bg-[#ECFDF5] text-right transition-colors cursor-pointer flex flex-col gap-3 min-h-[120px] justify-between"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#CBD5CE] group-hover:border-[#0F764A] flex items-center justify-center text-[#0F764A]">
                  <StickyNote className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="tabular-nums text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-[#CBD5CE] text-[#064E3B]">
                  {notes.length} פתקים
                </span>
              </div>
              <div className="space-y-1">
                <div className="font-display text-lg font-bold text-[#111C16]">
                  הודעות כלליות
                </div>
                <p className="text-xs text-[#3F4D44]">
                  פתקים והערות חופשיות עם אפשרות הוספה, עריכה ומחיקה.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectCategory('quotes')}
              className="group p-6 rounded-2xl border-2 border-[#CBD5CE] hover:border-[#0F764A] bg-[#F4F7F2] hover:bg-[#ECFDF5] text-right transition-colors cursor-pointer flex flex-col gap-3 min-h-[120px] justify-between"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#CBD5CE] group-hover:border-[#0F764A] flex items-center justify-center text-[#0F764A]">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="tabular-nums text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-[#CBD5CE] text-[#064E3B]">
                  {quotes.length} הצעות
                </span>
              </div>
              <div className="space-y-1">
                <div className="font-display text-lg font-bold text-[#111C16]">
                  הצעות מחיר שהוצעו
                </div>
                <p className="text-xs text-[#3F4D44]">
                  תיעוד שם לקוח, מה ביקש והצעת מחיר — כולל עריכה ומחיקה בכל עת.
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact navigation row: Back to the 2 buttons + switch between the 2 categories */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#CBD5CE] rounded-2xl p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory(null)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2] border border-[#CBD5CE] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>חזרה לתזכורות</span>
          </button>

          <button
            type="button"
            aria-pressed={activeCategory === 'notes'}
            onClick={() => handleSelectCategory('notes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeCategory === 'notes'
                ? 'bg-[#0F764A] border-[#0F764A] text-white'
                : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
            <span>הודעות כלליות</span>
          </button>

          <button
            type="button"
            aria-pressed={activeCategory === 'quotes'}
            onClick={() => handleSelectCategory('quotes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeCategory === 'quotes'
                ? 'bg-[#0F764A] border-[#0F764A] text-white'
                : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>הצעות מחיר שהוצעו</span>
          </button>
        </div>

        {isDirty && (
          <span className="text-xs font-bold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/50 px-2.5 py-1 rounded-lg">
            יש טקסט שלא נשמר
          </span>
        )}
      </div>

      {/* ONLY Category 1: הודעות כלליות */}
      {activeCategory === 'notes' && (
        <section aria-label="הודעות כלליות" className="space-y-5">
          <form
            onSubmit={handleSubmitNote}
            className="bg-white border border-[#CBD5CE] rounded-2xl p-4 md:p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base md:text-lg font-bold text-[#111C16]">
                {editingNoteId ? 'עריכת הודעה כללית' : 'הודעה כללית / פתק חדש'}
              </h2>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={handleCancelEditNote}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4D44] hover:text-[#111C16] px-2.5 py-1.5 rounded-lg border border-[#CBD5CE] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ביטול עריכה</span>
                </button>
              )}
            </div>

            {noteError && (
              <div className="p-2.5 rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-semibold text-[#991B1B]">
                {noteError}
              </div>
            )}

            <div>
              <label
                htmlFor="general-note-textarea"
                className="block text-xs font-semibold text-[#3F4D44] mb-1"
              >
                תוכן הפתק / ההודעה
              </label>
              <textarea
                id="general-note-textarea"
                rows={4}
                value={noteText}
                onChange={(e) => {
                  setNoteText(e.target.value);
                  if (noteError) setNoteError('');
                }}
                placeholder="כתבי כאן תזכורת, משימה או הערה חופשית..."
                className="w-full px-3 py-2.5 border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A] resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{editingNoteId ? 'שמור שינויים' : 'שמירה'}</span>
              </button>
            </div>
          </form>

          {sortedNotes.length === 0 ? (
            <div className="bg-white border border-[#CBD5CE] rounded-2xl p-8 text-center text-sm text-[#3F4D44]">
              עדיין אין הודעות כלליות שמורות. הוסיפי פתק ראשון למעלה.
            </div>
          ) : (
            <div className="bg-white border border-[#CBD5CE] rounded-2xl divide-y divide-[#E2E8E3] overflow-hidden shadow-xs">
              {sortedNotes.map((note) => {
                const isConfirming = confirmDeleteNoteId === note.id;
                const isEditingThis = editingNoteId === note.id;
                return (
                  <div
                    key={note.id}
                    className={`p-4 space-y-2.5 ${
                      isEditingThis ? 'bg-[#ECFDF5]/60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm text-[#111C16] whitespace-pre-wrap break-words leading-relaxed">
                          {note.text}
                        </p>
                        <div className="text-[11px] text-[#5A665E] tabular-nums">
                          {formatDateTimeHe(note.updatedAt)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label="ערוך הודעה"
                          onClick={() => handleStartEditNote(note)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="מחק הודעה"
                          onClick={() => handleRequestDeleteNote(note.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isConfirming && (
                      <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#991B1B]">
                          למחוק את ההודעה הזו?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteNote(note.id)}
                            className="px-3 py-1.5 min-h-[34px] bg-[#B91C1C] text-white font-bold rounded-lg cursor-pointer"
                          >
                            אישור מחיקה
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNoteId(null)}
                            className="px-3 py-1.5 min-h-[34px] bg-white border border-[#CBD5CE] text-[#111C16] rounded-lg cursor-pointer"
                          >
                            ביטול
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ONLY Category 2: הצעות מחיר שהוצעו */}
      {activeCategory === 'quotes' && (
        <section aria-label="הצעות מחיר שהוצעו" className="space-y-5">
          <form
            onSubmit={handleSubmitQuote}
            className="bg-white border border-[#CBD5CE] rounded-2xl p-4 md:p-5 space-y-3.5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base md:text-lg font-bold text-[#111C16]">
                {editingQuoteId ? 'עריכת הצעת מחיר' : 'הצעת מחיר חדשה שהוצעה'}
              </h2>
              {editingQuoteId && (
                <button
                  type="button"
                  onClick={handleCancelEditQuote}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4D44] hover:text-[#111C16] px-2.5 py-1.5 rounded-lg border border-[#CBD5CE] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ביטול עריכה</span>
                </button>
              )}
            </div>

            {quoteError && (
              <div className="p-2.5 rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-semibold text-[#991B1B]">
                {quoteError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quote-client-name"
                  className="block text-xs font-semibold text-[#3F4D44] mb-1"
                >
                  שם לקוח
                </label>
                <input
                  id="quote-client-name"
                  type="text"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    if (quoteError) setQuoteError('');
                  }}
                  placeholder="לדוגמה: דנה כהן / גן פרח"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A]"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-price-input"
                  className="block text-xs font-semibold text-[#3F4D44] mb-1"
                >
                  הצעת מחיר (₪)
                </label>
                <input
                  id="quote-price-input"
                  type="number"
                  min="0"
                  step="any"
                  value={quotedPrice}
                  onChange={(e) => {
                    setQuotedPrice(e.target.value);
                    if (quoteError) setQuoteError('');
                  }}
                  placeholder="לדוגמה: 450"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-xl text-sm tabular-nums focus:outline-none focus:border-[#0F764A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quote-request-details"
                className="block text-xs font-semibold text-[#3F4D44] mb-1"
              >
                מה ביקש
              </label>
              <textarea
                id="quote-request-details"
                rows={3}
                value={requestDetails}
                onChange={(e) => {
                  setRequestDetails(e.target.value);
                  if (quoteError) setQuoteError('');
                }}
                placeholder="פירוט הפעילות, כמות ילדים, תאריך מבוקש או בקשות מיוחדות..."
                className="w-full px-3 py-2.5 border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A] resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{editingQuoteId ? 'שמור שינויים' : 'שמירה'}</span>
              </button>
            </div>
          </form>

          {sortedQuotes.length === 0 ? (
            <div className="bg-white border border-[#CBD5CE] rounded-2xl p-8 text-center text-sm text-[#3F4D44]">
              עדיין אין הצעות מחיר שמורות. מלאי את הטופס למעלה כדי לשמור הצעה ראשונה.
            </div>
          ) : (
            <div className="bg-white border border-[#CBD5CE] rounded-2xl divide-y divide-[#E2E8E3] overflow-hidden shadow-xs">
              {sortedQuotes.map((quote) => {
                const isConfirming = confirmDeleteQuoteId === quote.id;
                const isEditingThis = editingQuoteId === quote.id;
                return (
                  <div
                    key={quote.id}
                    className={`p-4 space-y-2.5 ${
                      isEditingThis ? 'bg-[#ECFDF5]/60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleStartEditQuote(quote)}
                        className="min-w-0 flex-1 text-right space-y-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F764A] rounded-lg"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-[#111C16]">
                            {quote.clientName}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#ECFDF5] border border-[#6EE7B7] text-[#065F46] text-xs font-bold tabular-nums">
                            {formatShekels(quote.quotedPrice)}
                          </span>
                        </div>
                        <p className="text-sm text-[#3F4D44] whitespace-pre-wrap break-words leading-relaxed">
                          {quote.requestDetails}
                        </p>
                        <div className="text-[11px] text-[#5A665E] tabular-nums">
                          {formatDateTimeHe(quote.updatedAt)}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`ערוך הצעת מחיר עבור ${quote.clientName}`}
                          onClick={() => handleStartEditQuote(quote)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`מחק הצעת מחיר עבור ${quote.clientName}`}
                          onClick={() => handleRequestDeleteQuote(quote.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isConfirming && (
                      <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#991B1B]">
                          למחוק את הצעת המחיר עבור {quote.clientName}?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteQuote(quote.id)}
                            className="px-3 py-1.5 min-h-[34px] bg-[#B91C1C] text-white font-bold rounded-lg cursor-pointer"
                          >
                            אישור מחיקה
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteQuoteId(null)}
                            className="px-3 py-1.5 min-h-[34px] bg-white border border-[#CBD5CE] text-[#111C16] rounded-lg cursor-pointer"
                          >
                            ביטול
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
