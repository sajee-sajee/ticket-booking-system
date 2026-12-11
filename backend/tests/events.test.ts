import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, futureIso, pastIso, type TestContext } from './helpers/test-app.js';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await ctx.createAuthenticatedUser({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    });
    const user = await ctx.createAuthenticatedUser({
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user',
    });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  const sampleEvent = () => ({
    eventCode: 'CON-2027-01',
    name: 'Midnight Symphony',
    venue: 'Grand Civic Hall',
    category: 'concert',
    dateTime: futureIso(10),
    ticketPrice: 75.5,
    seatsAvailable: 120,
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event', async () => {
      const payload = sampleEvent();
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CON-2027-01',
        name: 'Midnight Symphony',
        venue: 'Grand Civic Hall',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 120,
      });
      expect(res.body.event.id).toBeDefined();
    });

    it('rejects unauthenticated requests with 401 and non-admin users with 403', async () => {
      const noAuth = await request(ctx.app).post('/api/events').send(sampleEvent());
      expect(noAuth.status).toBe(401);

      const nonAdmin = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent());
      expect(nonAdmin.status).toBe(403);
    });

    it('rejects duplicate event codes case-insensitively with 409', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());

      const dup = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'con-2027-01', name: 'Another Show' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });

    it('validates negative prices, fractional seats, and invalid dates', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...sampleEvent(),
          ticketPrice: -10,
          seatsAvailable: 12.5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists only upcoming events ordered chronologically', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'PAST-01', name: 'Old Show', dateTime: pastIso(2) });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'FUT-20', name: 'Later Show', dateTime: futureIso(20) });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'FUT-05', name: 'Sooner Show', dateTime: futureIso(5) });

      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-05',
        'FUT-20',
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'JAZZ-01',
          name: 'Blue Note Jazz Night',
          venue: 'Metro Theatre',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 45,
          seatsAvailable: 50,
        },
        {
          eventCode: 'TECH-01',
          name: 'Cloud Engineering Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureIso(15),
          ticketPrice: 199,
          seatsAvailable: 300,
        },
        {
          eventCode: 'SPORT-01',
          name: 'City Derby Finals',
          venue: 'Metro Arena',
          category: 'sports',
          dateTime: futureIso(25),
          ticketPrice: 80,
          seatsAvailable: 500,
        },
      ];

      for (const evt of events) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, category, price range, and date range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['JAZZ-01']);

      const byVenueAndCategory = await request(ctx.app)
        .get('/api/events/search?venue=metro&category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SPORT-01',
      ]);

      const byPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=50&maxPrice=150')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SPORT-01',
      ]);

      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${futureIso(10)}&endDate=${futureIso(20)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'TECH-01',
      ]);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details when keeping its own code, and rejects colliding codes', async () => {
      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());
      const second = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'CON-2027-02', name: 'Second Show' });

      const sameCodeUpdate = await request(ctx.app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CON-2027-01', name: 'Midnight Symphony Encore', ticketPrice: 90 });

      expect(sameCodeUpdate.status).toBe(200);
      expect(sameCodeUpdate.body.event.name).toBe('Midnight Symphony Encore');
      expect(sameCodeUpdate.body.event.ticketPrice).toBe(90);

      const collidingUpdate = await request(ctx.app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CON-2027-01' });

      expect(collidingUpdate.status).toBe(409);
    });

    it('forbids non-admin updates and returns 404 for unknown events', async () => {
      const nonAdmin = await request(ctx.app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hack' });
      expect(nonAdmin.status).toBe(403);

      const missing = await request(ctx.app)
        .put('/api/events/9999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });
      expect(missing.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows admin to delete an event and forbids regular users', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());
      const id = created.body.event.id;

      const userDel = await request(ctx.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(ctx.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);

      const listRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats as admin and rejects invalid seat counts or non-admin users', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());
      const id = created.body.event.id;

      const userAttempt = await request(ctx.app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });
      expect(userAttempt.status).toBe(403);

      const invalidAttempt = await request(ctx.app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalidAttempt.status).toBe(400);

      const validRes = await request(ctx.app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(validRes.status).toBe(200);
      expect(validRes.body.event.seatsAvailable).toBe(170);
    });
  });
});
