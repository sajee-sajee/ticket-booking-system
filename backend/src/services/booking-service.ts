import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/app-error.js';
import type { BookingRepository } from '../repositories/booking-repository.js';
import type { EventRepository } from '../repositories/event-repository.js';
import type { BookingRecord, BookingWithEvent } from '../types/domain.js';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository
  ) {}

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookings.findByUserId(userId);
  }

  bookTickets(userId: number, eventId: number, tickets: number): BookingRecord {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    return this.bookings.runInTransaction(() => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for an event that has already started or passed');
      }

      if (tickets > event.seatsAvailable) {
        const message =
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${event.seatsAvailable} seat(s) available for this event`;
        throw new ConflictError(message);
      }

      // Snapshot the price at booking time so later price edits do not alter past receipts.
      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

      return this.bookings.createAndDecrementSeats({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: new Date().toISOString(),
      });
    });
  }

  cancelBooking(userId: number, bookingId: number): BookingRecord {
    return this.bookings.runInTransaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled');
      }

      const event = this.events.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started or passed');
      }

      return this.bookings.markCancelledAndRestoreSeats(
        booking.id,
        booking.eventId,
        booking.tickets
      );
    });
  }
}
