import type {
  BookingItem,
  EventFormValues,
  EventItem,
  EventSearchFilters,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Something went wrong', response.status);
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return request<{ user: User }>('/auth/me', {}, token);
  },

  getEvents(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${query}`, {}, token);
  },

  searchEvents(token: string, filters: Partial<EventSearchFilters>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && String(value).trim() !== '') {
        params.set(key, String(value).trim());
      }
    }
    const qs = params.toString();
    return request<{ events: EventItem[] }>(
      qs ? `/events/search?${qs}` : '/events',
      {},
      token
    );
  },

  createEvent(token: string, payload: EventFormValues) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(token: string, id: number, payload: Partial<EventFormValues>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: number) {
    return request<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  addSeats(token: string, id: number, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(token: string, eventId: number, tickets: number) {
    return request<{ booking: Omit<BookingItem, 'event'> }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: number) {
    return request<{ booking: Omit<BookingItem, 'event'> }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};
