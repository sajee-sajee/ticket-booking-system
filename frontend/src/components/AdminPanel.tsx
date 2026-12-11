import { Pencil, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventFormValues, EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  getCategoryBadgeClass,
  isEventPast,
  toDatetimeLocalValue,
} from '../utils/format';

interface AdminPanelProps {
  events: EventItem[];
  onCreateEvent: (values: EventFormValues) => Promise<void>;
  onUpdateEvent: (id: number, values: EventFormValues) => Promise<void>;
  onDeleteEvent: (id: number) => Promise<void>;
  onAddSeats: (id: number, seats: number) => Promise<void>;
}

const EMPTY_FORM: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: 50,
  seatsAvailable: 100,
};

export function AdminPanel({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminPanelProps) {
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formValues, setFormValues] = useState<EventFormValues>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(25);
  const [seatError, setSeatError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const formDialogRef = useRef<HTMLDialogElement>(null);
  const seatsDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = formDialogRef.current;
    if (!dialog) return;
    if (formOpen && !dialog.open) dialog.showModal();
    if (!formOpen && dialog.open) dialog.close();
  }, [formOpen]);

  useEffect(() => {
    const dialog = seatsDialogRef.current;
    if (!dialog) return;
    if (seatTarget && !dialog.open) dialog.showModal();
    if (!seatTarget && dialog.open) dialog.close();
  }, [seatTarget]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  function openCreateModal() {
    setEditingEvent(null);
    const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setFormValues({
      ...EMPTY_FORM,
      dateTime: toDatetimeLocalValue(defaultDate.toISOString()),
    });
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(event: EventItem) {
    setEditingEvent(event);
    setFormValues({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDatetimeLocalValue(event.dateTime),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const payload: EventFormValues = {
        ...formValues,
        dateTime: new Date(formValues.dateTime).toISOString(),
        ticketPrice: Number(formValues.ticketPrice),
        seatsAvailable: Number(formValues.seatsAvailable),
      };

      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSeatsSubmit(e: FormEvent) {
    e.preventDefault();
    if (!seatTarget) return;
    setSeatError(null);
    setSubmitting(true);

    try {
      await onAddSeats(seatTarget.id, seatsToAdd);
      setSeatTarget(null);
    } catch (err) {
      setSeatError(err instanceof ApiError ? err.message : 'Unable to add seats');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await onDeleteEvent(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Event Inventory</h2>
          <p className="text-sm text-slate-500">
            Create new events, update event details, release extra seats, or remove cancelled listings.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add Event</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Schedule</th>
                <th className="px-4 py-3.5 text-right">Price</th>
                <th className="px-4 py-3.5 text-right">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.map((evt) => {
                const past = isEventPast(evt.dateTime);
                return (
                  <tr key={evt.id} className="hover:bg-stone-50/60">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {evt.eventCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{evt.name}</p>
                      <p className="text-xs text-slate-500">{evt.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${getCategoryBadgeClass(
                          evt.category
                        )}`}
                      >
                        {evt.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      <span>{formatEventDate(evt.dateTime)}</span>
                      {past && (
                        <span className="ml-2 rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-stone-700">
                          Past
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums">
                      <span
                        className={
                          evt.seatsAvailable === 0 ? 'text-rose-600' : 'text-slate-900'
                        }
                      >
                        {evt.seatsAvailable}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(evt);
                            setSeatsToAdd(25);
                            setSeatError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Seats</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${evt.name}`}
                          onClick={() => openEditModal(evt)}
                          className="rounded-lg border border-stone-200 p-1.5 text-slate-600 hover:bg-stone-100 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${evt.name}`}
                          onClick={() => setDeleteTarget(evt)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="admin-event-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setFormOpen(false);
        }}
        className="w-full max-w-lg rounded-2xl shadow-2xl"
      >
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h1 id="admin-event-modal-title" className="text-xl font-bold text-slate-900">
              {editingEvent ? 'Update Event' : 'Create New Event'}
            </h1>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close event dialog"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="event-code"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Event code
                </label>
                <input
                  id="event-code"
                  name="eventCode"
                  type="text"
                  required
                  autoFocus
                  value={formValues.eventCode}
                  onChange={(e) =>
                    setFormValues((v) => ({ ...v, eventCode: e.target.value }))
                  }
                  placeholder="CON-2027-500"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label
                  htmlFor="event-category"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Category
                </label>
                <select
                  id="event-category"
                  name="category"
                  value={formValues.category}
                  onChange={(e) =>
                    setFormValues((v) => ({ ...v, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="event-name" className="mb-1 block text-xs font-semibold text-slate-700">
                Event name
              </label>
              <input
                id="event-name"
                name="name"
                type="text"
                required
                value={formValues.name}
                onChange={(e) => setFormValues((v) => ({ ...v, name: e.target.value }))}
                placeholder="Summer Jazz Gala"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="event-venue"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Venue
              </label>
              <input
                id="event-venue"
                name="venue"
                type="text"
                required
                value={formValues.venue}
                onChange={(e) => setFormValues((v) => ({ ...v, venue: e.target.value }))}
                placeholder="City Symphony Hall"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="event-price"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Price ($)
                </label>
                <input
                  id="event-price"
                  name="ticketPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={formValues.ticketPrice}
                  onChange={(e) =>
                    setFormValues((v) => ({ ...v, ticketPrice: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
                />
              </div>

              <div className="sm:col-span-1">
                <label
                  htmlFor="event-seats"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Seats available
                </label>
                <input
                  id="event-seats"
                  name="seatsAvailable"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={formValues.seatsAvailable}
                  onChange={(e) =>
                    setFormValues((v) => ({
                      ...v,
                      seatsAvailable: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
                />
              </div>

              <div className="sm:col-span-1">
                <label
                  htmlFor="event-datetime"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Date &amp; time
                </label>
                <input
                  id="event-datetime"
                  name="dateTime"
                  type="datetime-local"
                  required
                  value={formValues.dateTime}
                  onChange={(e) =>
                    setFormValues((v) => ({ ...v, dateTime: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* Add Seats Modal */}
      <dialog
        ref={seatsDialogRef}
        aria-labelledby="add-seats-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setSeatTarget(null);
        }}
        className="w-full max-w-sm rounded-2xl shadow-2xl"
      >
        {seatTarget && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h1 id="add-seats-modal-title" className="text-lg font-bold text-slate-900">
              Add Seats
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {seatTarget.name} currently has{' '}
              <strong className="text-slate-900">{seatTarget.seatsAvailable}</strong> seats
              available.
            </p>

            {seatError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {seatError}
              </div>
            )}

            <form onSubmit={handleSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="seats-to-add"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Additional seats
                </label>
                <input
                  id="seats-to-add"
                  name="seats"
                  type="number"
                  min={1}
                  step={1}
                  required
                  autoFocus
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-base font-semibold text-slate-900 tabular-nums outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? 'Adding...' : `Add ${seatsToAdd} Seats`}
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>

      {/* Delete Confirmation Modal */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-event-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setDeleteTarget(null);
        }}
        className="w-full max-w-sm rounded-2xl shadow-2xl"
      >
        {deleteTarget && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h1 id="delete-event-modal-title" className="text-lg font-bold text-slate-900">
              Delete Event?
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> (
              {deleteTarget.eventCode})? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-stone-50"
              >
                Keep Event
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {submitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
