import type Database from 'better-sqlite3';
import type { EventRecord } from '../types/domain.js';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface CreateEventRecord {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventRecord {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ? COLLATE NOCASE')
      .get(eventCode) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const sql = includePast
      ? 'SELECT * FROM events ORDER BY date_time ASC'
      : 'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC';
    const rows = (includePast
      ? this.db.prepare(sql).all()
      : this.db.prepare(sql).all(nowIso)) as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchQuery, nowIso: string): EventRecord[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }

    if (filters.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.trim().toLowerCase()}%`);
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.trim().toLowerCase()}%`);
    }

    if (filters.category) {
      clauses.push('LOWER(category) = ?');
      params.push(filters.category.trim().toLowerCase());
    }

    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  create(input: CreateEventRecord): EventRecord {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events
          (event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode,
        input.name,
        input.venue,
        input.category,
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
        now,
        now
      );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, input: UpdateEventRecord): EventRecord | null {
    const current = this.findById(id);
    if (!current) {
      return null;
    }

    const updatedAt = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?,
             name = ?,
             venue = ?,
             category = ?,
             date_time = ?,
             ticket_price = ?,
             seats_available = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.eventCode ?? current.eventCode,
        input.name ?? current.name,
        input.venue ?? current.venue,
        input.category ?? current.category,
        input.dateTime ?? current.dateTime,
        input.ticketPrice ?? current.ticketPrice,
        input.seatsAvailable ?? current.seatsAvailable,
        updatedAt,
        id
      );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  addSeats(id: number, seats: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(seats, updatedAt, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }

  private mapRow(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
