import { Ban, Calendar, CheckCircle2, MapPin, Ticket } from 'lucide-react';
import { useState } from 'react';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryBadgeClass, isEventPast } from '../utils/format';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  onCancelBooking: (bookingId: number) => Promise<void>;
  onBrowseEvents: () => void;
}

export function MyBookingsView({
  bookings,
  onCancelBooking,
  onBrowseEvents,
}: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  async function handleCancel(bookingId: number) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-slate-500">
          <Ticket className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">No bookings yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          When you reserve seats for an upcoming event, your tickets will appear here.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Browse upcoming events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const started = isEventPast(booking.event.dateTime);
        const isCancelled = booking.status === 'cancelled';
        const canCancel = !isCancelled && !started;

        return (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isCancelled
                      ? 'bg-stone-100 text-stone-600'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {isCancelled ? (
                    <Ban className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {isCancelled ? 'Cancelled' : 'Confirmed'}
                </span>

                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${getCategoryBadgeClass(
                    booking.event.category
                  )}`}
                >
                  {booking.event.category}
                </span>

                <span className="font-mono text-xs text-slate-500">
                  {booking.event.eventCode}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formatEventDate(booking.event.dateTime)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {booking.event.venue}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Booked on {formatEventDate(booking.bookedAt)}
              </p>
            </div>

            <div className="flex flex-row items-center justify-between gap-5 border-t border-stone-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-xs font-medium text-slate-500">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="text-xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>

              {canCancel ? (
                <button
                  type="button"
                  disabled={cancellingId === booking.id}
                  onClick={() => handleCancel(booking.id)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-400">
                  {isCancelled ? 'Seats returned' : 'Event already started'}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
