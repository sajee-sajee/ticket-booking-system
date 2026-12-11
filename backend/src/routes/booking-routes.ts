import { Router, type RequestHandler } from 'express';
import type { BookingService } from '../services/booking-service.js';
import { parseNumericId } from './params.js';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req, res, next) => {
    try {
      const bookings = bookingService.getUserBookings(req.user!.sub);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', (req, res, next) => {
    try {
      const bookingId = parseNumericId(req.params.id, 'booking');
      const booking = bookingService.cancelBooking(req.user!.sub, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
