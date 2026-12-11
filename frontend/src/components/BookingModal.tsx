import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event) {
      setTickets(1);
      setError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [event]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-md rounded-2xl shadow-2xl"
    >
      {event && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold text-indigo-600">
                {event.eventCode}
              </p>
              <h1 id="booking-modal-title" className="mt-1 text-xl font-bold text-slate-900">
                Book Tickets
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking dialog"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 rounded-xl bg-stone-50 p-3.5 text-sm">
            <p className="font-semibold text-slate-900">{event.name}</p>
            <p className="mt-1 text-slate-600">{event.venue}</p>
            <p className="text-slate-500">{formatEventDate(event.dateTime)}</p>
          </div>

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="booking-ticket-count"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Number of tickets ({event.seatsAvailable} available)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300 text-slate-700 hover:bg-stone-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="booking-ticket-count"
                  name="tickets"
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  step={1}
                  required
                  autoFocus
                  value={tickets}
                  onChange={(e) => setTickets(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 rounded-xl border border-stone-300 py-2 text-center text-base font-semibold text-slate-900 tabular-nums outline-none focus:border-indigo-600"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300 text-slate-700 hover:bg-stone-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-stone-200 px-4 py-3">
              <span className="text-sm text-slate-600">
                {tickets} &times; {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-lg font-bold text-slate-900 tabular-nums">
                {formatCurrency(tickets * event.ticketPrice)}
              </span>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Confirming...' : `Confirm ${formatCurrency(tickets * event.ticketPrice)}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
}
