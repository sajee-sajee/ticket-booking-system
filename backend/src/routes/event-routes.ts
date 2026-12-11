import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/app-error.js';
import type { EventService } from '../services/event-service.js';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(40),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(50),
  dateTime: z.string().min(1, 'Date and time is required'),
  ticketPrice: z.number().finite().min(0, 'Ticket price must be zero or greater'),
  seatsAvailable: z.number().int('Seats available must be a whole number').min(0),
});

const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);

const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Must add at least 1 seat'),
});

const optionalNumberQuery = z.preprocess((value) => {
  if (value === undefined || value === '') return undefined;
  return Number(value);
}, z.number().finite().min(0).optional());

const searchQuerySchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  minPrice: optionalNumberQuery,
  maxPrice: optionalNumberQuery,
  includePast: z.enum(['true', 'false']).optional(),
});

function parseIdParam(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError('Invalid numeric resource ID');
  }
  return id;
}

export function createEventRouter(
  eventService: EventService,
  authenticate: RequestHandler,
  requireAdmin: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', (req, res, next) => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = eventService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.get('/search', (req, res, next) => {
    try {
      const query = searchQuerySchema.parse(req.query);
      const events = eventService.search({
        name: query.name,
        venue: query.venue,
        category: query.category,
        startDate: query.startDate,
        endDate: query.endDate,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        includePast: query.includePast === 'true',
      });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAdmin, (req, res, next) => {
    try {
      const payload = createEventSchema.parse(req.body);
      const event = eventService.create(payload);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const payload = updateEventSchema.parse(req.body);
      const event = eventService.update(id, payload);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      eventService.delete(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/add-seats', requireAdmin, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id);
      const { seats } = addSeatsSchema.parse(req.body);
      const event = eventService.addSeats(id, seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
