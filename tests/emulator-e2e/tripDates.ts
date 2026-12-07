import { tripDay } from '../../src/domain/dates';

// Include the real business day so browser clocks, Auth expiry and outbox leases
// continue to advance normally throughout the connected tests.
const day = tripDay(new Date().toISOString(),'America/Bogota');
const noon = Date.parse(day + 'T17:00:00.000Z');
const offsetDay = (days: number) => new Date(noon + days * 86_400_000).toISOString().slice(0,10);

export const tripDates = { start: offsetDay(-1),end: offsetDay(2),day,occurredAt: new Date(noon).toISOString() };
