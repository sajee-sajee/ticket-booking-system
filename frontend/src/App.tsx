import { CalendarX2, CheckCircle2, Info } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { BookingItem, EventFormValues, EventItem, EventSearchFilters } from './types';

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

function Dashboard() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshData = useCallback(
    async (activeFilters: EventSearchFilters = filters) => {
      if (!token || !user) return;
      setLoadingEvents(true);
      try {
        const hasFilters = Object.values(activeFilters).some((v) => v.trim() !== '');
        const [eventsRes, bookingsRes] = await Promise.all([
          hasFilters
            ? api.searchEvents(token, activeFilters)
            : api.getEvents(token, false),
          api.getMyBookings(token),
        ]);

        setEvents(eventsRes.events);
        setBookings(bookingsRes.bookings);

        if (user.role === 'admin') {
          const allRes = await api.getEvents(token, true);
          setAdminEvents(allRes.events);
        }
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Failed to load data');
      } finally {
        setLoadingEvents(false);
      }
    },
    [token, user, filters, showToast]
  );

  useEffect(() => {
    refreshData();
  }, [token, user]);

  async function handleSearch(nextFilters: EventSearchFilters) {
    await refreshData(nextFilters);
  }

  async function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
    await refreshData(INITIAL_FILTERS);
  }

  async function handleBookTickets(eventId: number, tickets: number) {
    if (!token) return;
    await api.bookTickets(token, eventId, tickets);
    setBookingEvent(null);
    showToast('success', `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} successfully.`);
    await refreshData();
  }

  async function handleCancelBooking(bookingId: number) {
    if (!token) return;
    try {
      await api.cancelBooking(token, bookingId);
      showToast('success', 'Booking cancelled and seats returned.');
      await refreshData();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Unable to cancel booking');
    }
  }

  async function handleCreateEvent(values: EventFormValues) {
    if (!token) return;
    await api.createEvent(token, values);
    showToast('success', `Created event ${values.eventCode}.`);
    await refreshData();
  }

  async function handleUpdateEvent(id: number, values: EventFormValues) {
    if (!token) return;
    await api.updateEvent(token, id, values);
    showToast('success', 'Event details updated.');
    await refreshData();
  }

  async function handleDeleteEvent(id: number) {
    if (!token) return;
    try {
      await api.deleteEvent(token, id);
      showToast('success', 'Event deleted.');
      await refreshData();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Unable to delete event');
    }
  }

  async function handleAddSeats(id: number, seats: number) {
    if (!token) return;
    await api.addSeats(token, id, seats);
    showToast('success', `Added ${seats} seats.`);
    await refreshData();
  }

  if (!user) return null;

  const activeBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-screen bg-[#f7f6f2]">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={logout}
        bookingCount={activeBookingsCount}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {activeTab === 'events' && (
          <section aria-labelledby="upcoming-heading" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 id="upcoming-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Discover upcoming live performances, tech summits, matches, and theatre productions.
                </p>
              </div>
              <p className="text-sm font-medium text-slate-500 tabular-nums">
                {events.length} {events.length === 1 ? 'event' : 'events'} available
              </p>
            </div>

            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSearch={handleSearch}
              onReset={handleResetFilters}
            />

            {loadingEvents ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <CalendarX2 className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-3 text-lg font-bold text-slate-900">No matching events</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Try widening your search criteria or clearing active filters.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBook={(selected) => setBookingEvent(selected)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'bookings' && (
          <section aria-labelledby="bookings-heading" className="space-y-6">
            <div>
              <h1 id="bookings-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                My Bookings
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Review your reserved tickets or cancel confirmed bookings before an event begins.
              </p>
            </div>

            <MyBookingsView
              bookings={bookings}
              onCancelBooking={handleCancelBooking}
              onBrowseEvents={() => setActiveTab('events')}
            />
          </section>
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <section aria-labelledby="admin-heading" className="space-y-6">
            <div>
              <h1 id="admin-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Admin Console
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Manage schedules, pricing, and venue capacity across all events.
              </p>
            </div>

            <AdminPanel
              events={adminEvents}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </section>
        )}
      </main>

      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleBookTickets}
      />
    </div>
  );
}

function AppShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f6f2] text-sm font-medium text-slate-500">
        Loading StagePass...
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthView />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
