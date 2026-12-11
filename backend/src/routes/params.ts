import { ValidationError } from '../errors/app-error.js';

export function parseNumericId(raw: string, label = 'resource'): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError(`Invalid numeric ${label} ID`);
  }
  return id;
}
