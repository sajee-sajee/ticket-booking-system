import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, futureIso, pastIso, type TestContext } from './helpers/test-app.js';

describe('Bookings API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: number;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await ctx.createAuthenticatedUser({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    });
    const alice = await ctx.createAuthenticatedUser({
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
    });
    const bob = await ctx.createAuthenticatedUser({
      name: 'Bob',
      email: 'bob@example.com',
      role: 'user',
    });

    adminToken = admin.token;
    aliceToken = alice.token;
    bobToken = bob.token;

    const eventRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'THEATRE-01',
        name: 'Hamlet Live',
        venue: 'Royal Playhouse',
        category: 'theatre',
        dateTime: futureIso(7),
        ticketPrice: 49.99,
        seatsAvailable: 10,
      });

    upcomingEventId = eventRes.body.event.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates total price snapshot, and decrements seats available', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
      });
      expect(bookRes.body.booking.bookedAt).toBeDefined();

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const updatedEvent = eventsRes.body.events.find(
        (e: { id: number }) => e.id === upcomingEventId
      );
      expect(updatedEvent.seatsAvailable).toBe(7);

      // Updating ticket price later must not alter historical booking totals.
      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 100 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects non-whole, zero, or negative ticket counts without changing seats', async () => {
      for (const badTickets of [0, -2, 1.5, 'two']) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than available seats without changing seats', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seat/i);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking an event whose date and time have already passed', async () => {
      const pastRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-99',
          name: 'Yesterday Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastIso(1),
          ticketPrice: 30,
          seatsAvailable: 50,
        });

      const res = await request(ctx.app)
        .post(`/api/events/${pastRes.body.event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('requires authentication and returns 404 for unknown events', async () => {
      const unauth = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .send({ tickets: 1 });
      expect(unauth.status).toBe(401);

      const missing = await request(ctx.app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect(missing.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the authenticated user bookings with event details', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceRes = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.bookings).toHaveLength(1);
      expect(aliceRes.body.bookings[0]).toMatchObject({
        tickets: 2,
        totalPrice: 99.98,
        status: 'confirmed',
        event: {
          id: upcomingEventId,
          eventCode: 'THEATRE-01',
          name: 'Hamlet Live',
          venue: 'Royal Playhouse',
        },
      });
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(ctx.app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let bookingId: number;

    beforeEach(async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      bookingId = bookRes.body.booking.id;
    });

    it('cancels the booking, restores seats available, and prevents double cancellation', async () => {
      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);

      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      // Seats must still be 10 after a rejected duplicate cancellation.
      const eventsAfter = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsAfter.body.events[0].seatsAvailable).toBe(10);
    });

    it('forbids another user (or even an admin) from cancelling someone else booking', async () => {
      const bobAttempt = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobAttempt.status).toBe(403);

      const adminAttempt = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminAttempt.status).toBe(403);
    });

    it('rejects cancellation once the event has already started', async () => {
      // Simulate time advancing past the event start time.
      const db = new Database(ctx.dbPath);
      db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(pastIso(1), upcomingEventId);
      db.close();

      const res = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started|passed/i);
    });
  });
});
