import { ConflictError, NotFoundError, ValidationError } from '../errors/app-error.js';
import type {
  CreateEventRecord,
  EventRepository,
  EventSearchQuery,
  UpdateEventRecord,
} from '../repositories/event-repository.js';
import type { EventRecord } from '../types/domain.js';

export class EventService {
  constructor(private readonly events: EventRepository) {}

  listUpcoming(includePast = false): EventRecord[] {
    return this.events.findUpcoming(new Date().toISOString(), includePast);
  }

  search(filters: EventSearchQuery): EventRecord[] {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    const normalized: EventSearchQuery = {
      ...filters,
      startDate: filters.startDate ? this.normalizeBoundaryDate(filters.startDate, 'start') : undefined,
      endDate: filters.endDate ? this.normalizeBoundaryDate(filters.endDate, 'end') : undefined,
    };

    return this.events.search(normalized, new Date().toISOString());
  }

  create(input: CreateEventRecord): EventRecord {
    const eventCode = input.eventCode.trim();
    if (this.events.findByCode(eventCode)) {
      throw new ConflictError(`Event code "${eventCode}" is already in use`);
    }

    return this.events.create({
      eventCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: this.toIsoTimestamp(input.dateTime),
      ticketPrice: Math.round(input.ticketPrice * 100) / 100,
      seatsAvailable: input.seatsAvailable,
    });
  }

  update(id: number, input: UpdateEventRecord): EventRecord {
    const existing = this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    let nextCode = input.eventCode?.trim();
    if (nextCode) {
      const owner = this.events.findByCode(nextCode);
      if (owner && owner.id !== id) {
        throw new ConflictError(`Event code "${nextCode}" is already in use`);
      }
    }

    const updated = this.events.update(id, {
      eventCode: nextCode,
      name: input.name?.trim(),
      venue: input.venue?.trim(),
      category: input.category?.trim().toLowerCase(),
      dateTime: input.dateTime ? this.toIsoTimestamp(input.dateTime) : undefined,
      ticketPrice:
        input.ticketPrice !== undefined ? Math.round(input.ticketPrice * 100) / 100 : undefined,
      seatsAvailable: input.seatsAvailable,
    });

    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  delete(id: number): void {
    const deleted = this.events.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  addSeats(id: number, seats: number): EventRecord {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }

    const updated = this.events.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  private toIsoTimestamp(raw: string): string {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError('Invalid event date and time');
    }
    return parsed.toISOString();
  }

  private normalizeBoundaryDate(raw: string, bound: 'start' | 'end'): string {
    // Expand YYYY-MM-DD inputs to cover the full calendar day in UTC.
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return bound === 'start' ? `${raw}T00:00:00.000Z` : `${raw}T23:59:59.999Z`;
    }
    return this.toIsoTimestamp(raw);
  }
}
