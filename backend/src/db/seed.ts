import bcrypt from 'bcryptjs';
import { openDatabase } from './connection.js';
import { loadEnv } from '../config/env.js';
import { EventRepository } from '../repositories/event-repository.js';
import { UserRepository } from '../repositories/user-repository.js';

function daysFromNow(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

export async function seedDatabase(databasePath: string): Promise<void> {
  const db = openDatabase(databasePath);
  const users = new UserRepository(db);
  const events = new EventRepository(db);

  try {
    if (!users.findByEmail('admin@stagepass.dev')) {
      const passwordHash = await bcrypt.hash('Admin123!', 10);
      users.create({
        name: 'StagePass Admin',
        email: 'admin@stagepass.dev',
        passwordHash,
        role: 'admin',
      });
    }

    if (!users.findByEmail('alex@stagepass.dev')) {
      const passwordHash = await bcrypt.hash('User123!', 10);
      users.create({
        name: 'Alex Morgan',
        email: 'alex@stagepass.dev',
        passwordHash,
        role: 'user',
      });
    }

    const starterEvents = [
      {
        eventCode: 'CON-2027-101',
        name: 'Aurora Philharmonic: Starlight Symphony',
        venue: 'Grand Civic Concert Hall',
        category: 'concert',
        dateTime: daysFromNow(6, 19),
        ticketPrice: 85,
        seatsAvailable: 64,
      },
      {
        eventCode: 'TECH-2027-204',
        name: 'Distributed Systems & Craft Summit',
        venue: 'Harborview Convention Center',
        category: 'conference',
        dateTime: daysFromNow(12, 9),
        ticketPrice: 149,
        seatsAvailable: 120,
      },
      {
        eventCode: 'SPR-2027-309',
        name: 'Metro Premier League: City vs. Rovers',
        venue: 'Eastside National Stadium',
        category: 'sports',
        dateTime: daysFromNow(18, 17),
        ticketPrice: 55,
        seatsAvailable: 240,
      },
      {
        eventCode: 'THT-2027-412',
        name: 'The Glass Menagerie (Evening Revival)',
        venue: 'Lyric Repertory Playhouse',
        category: 'theatre',
        dateTime: daysFromNow(22, 20),
        ticketPrice: 68,
        seatsAvailable: 28,
      },
      {
        eventCode: 'CON-2027-118',
        name: 'Velvet Echoes Indie Showcase',
        venue: 'Foundry Warehouse Stage',
        category: 'concert',
        dateTime: daysFromNow(29, 21),
        ticketPrice: 42,
        seatsAvailable: 0,
      },
      {
        eventCode: 'TECH-2027-225',
        name: 'Frontend Architecture Workshop',
        venue: 'Design District Loft',
        category: 'conference',
        dateTime: daysFromNow(36, 10),
        ticketPrice: 95,
        seatsAvailable: 35,
      },
    ];

    for (const evt of starterEvents) {
      if (!events.findByCode(evt.eventCode)) {
        events.create(evt);
      }
    }
  } finally {
    db.close();
  }
}

const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  const env = loadEnv();
  await seedDatabase(env.databasePath);
  console.log(`Seeded database at ${env.databasePath}`);
}
