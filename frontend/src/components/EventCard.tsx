import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  getCategoryBadgeClass,
  isEventPast,
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventPast(event.dateTime);
  const disabled = soldOut || started;

  const seatTone = soldOut
    ? 'text-rose-700 bg-rose-50'
    : event.seatsAvailable <= 15
      ? 'text-amber-800 bg-amber-50'
      : 'text-emerald-700 bg-emerald-50';

  const buttonLabel = started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-500">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-700">
          {event.name}
        </h3>

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{formatEventDate(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{event.venue}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-stone-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Ticket price</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${seatTone}`}
          >
            <Users className="h-3.5 w-3.5" />
            {soldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
        >
          <Ticket className="h-4 w-4" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </article>
  );
}
