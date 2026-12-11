import type Database from 'better-sqlite3';
import type { BookingRecord, BookingStatus, BookingWithEvent } from '../types/domain.js';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

export interface CreateBookingRecord {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
}

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  runInTransaction<T>(work: () => T): T {
    return this.db.transaction(work).immediate();
  }

  findById(id: number): BookingRecord | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id,
           b.user_id,
           b.event_id,
           b.tickets,
           b.total_price,
           b.booked_at,
           b.status,
           e.event_code,
           e.name AS event_name,
           e.venue AS event_venue,
           e.category AS event_category,
           e.date_time AS event_date_time,
           e.ticket_price AS event_ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: row.event_ticket_price,
      },
    }));
  }

  createAndDecrementSeats(input: CreateBookingRecord): BookingRecord {
    const updatedAt = new Date().toISOString();
    const seatUpdate = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND seats_available >= ?`
      )
      .run(input.tickets, updatedAt, input.eventId, input.tickets);

    if (seatUpdate.changes === 0) {
      throw new Error('Failed to reserve seats atomically');
    }

    const insert = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

    return this.findById(Number(insert.lastInsertRowid))!;
  }

  markCancelledAndRestoreSeats(bookingId: number, eventId: number, tickets: number): BookingRecord {
    const updatedAt = new Date().toISOString();
    this.db
      .prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`)
      .run(bookingId);

    this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(tickets, updatedAt, eventId);

    return this.findById(bookingId)!;
  }

  private mapRow(row: BookingRow): BookingRecord {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
    };
  }
}
