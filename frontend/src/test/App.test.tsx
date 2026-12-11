import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { MyBookingsView } from '../components/MyBookingsView';
import type { BookingItem, EventItem } from '../types';

const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
const pastDate = new Date(Date.now() - 2 * 86_400_000).toISOString();

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    eventCode: 'CON-101',
    name: 'Jazz Night',
    venue: 'Civic Hall',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 50,
    seatsAvailable: 20,
    createdAt: futureDate,
    updatedAt: futureDate,
    ...overrides,
  };
}

describe('EventCard', () => {
  it('enables booking for upcoming events with available seats', () => {
    const onBook = vi.fn();
    const evt = makeEvent();

    render(<EventCard event={evt} onBook={onBook} />);

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();

    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(evt);
  });

  it('disables Book button when sold out or when event has already started', () => {
    const soldOut = makeEvent({ seatsAvailable: 0 });
    const { rerender } = render(<EventCard event={soldOut} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    const started = makeEvent({ dateTime: pastDate, seatsAvailable: 15 });
    rerender(<EventCard event={started} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });
});

describe('BookingModal', () => {
  it('updates total price when ticket quantity changes and submits booking', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const evt = makeEvent({ ticketPrice: 45, seatsAvailable: 5 });

    render(<BookingModal event={evt} onClose={vi.fn()} onConfirm={onConfirm} />);

    expect(screen.getByText('Confirm $45.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    fireEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByText('Confirm $135.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm \$135\.00/i }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(1, 3);
    });
  });
});

describe('MyBookingsView', () => {
  it('shows Cancel button only for confirmed future bookings', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);

    const bookings: BookingItem[] = [
      {
        id: 1,
        userId: 10,
        eventId: 1,
        tickets: 2,
        totalPrice: 100,
        bookedAt: pastDate,
        status: 'confirmed',
        event: {
          id: 1,
          eventCode: 'CON-101',
          name: 'Upcoming Concert',
          venue: 'Civic Hall',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 50,
        },
      },
      {
        id: 2,
        userId: 10,
        eventId: 2,
        tickets: 1,
        totalPrice: 40,
        bookedAt: pastDate,
        status: 'cancelled',
        event: {
          id: 2,
          eventCode: 'THT-202',
          name: 'Cancelled Play',
          venue: 'Lyric',
          category: 'theatre',
          dateTime: futureDate,
          ticketPrice: 40,
        },
      },
      {
        id: 3,
        userId: 10,
        eventId: 3,
        tickets: 3,
        totalPrice: 180,
        bookedAt: pastDate,
        status: 'confirmed',
        event: {
          id: 3,
          eventCode: 'SPR-303',
          name: 'Past Match',
          venue: 'Stadium',
          category: 'sports',
          dateTime: pastDate,
          ticketPrice: 60,
        },
      },
    ];

    render(
      <MyBookingsView
        bookings={bookings}
        onCancelBooking={onCancel}
        onBrowseEvents={vi.fn()}
      />
    );

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(cancelButtons[0]);
    await waitFor(() => {
      expect(onCancel).toHaveBeenCalledWith(1);
    });

    expect(screen.getByText(/seats returned/i)).toBeInTheDocument();
    expect(screen.getByText(/event already started/i)).toBeInTheDocument();
  });
});
