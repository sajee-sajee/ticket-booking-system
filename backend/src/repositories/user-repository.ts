import type Database from 'better-sqlite3';
import type { User, UserRole } from '../types/domain.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users
         WHERE email = ? COLLATE NOCASE`
      )
      .get(email) as UserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const row = this.db
      .prepare(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users
         WHERE id = ?`
      )
      .get(id) as UserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  create(input: CreateUserInput): User {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(input.name, input.email, input.passwordHash, input.role, now);

    return {
      id: Number(result.lastInsertRowid),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: now,
    };
  }

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
