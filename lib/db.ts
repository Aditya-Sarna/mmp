import fs from 'fs';
import path from 'path';
import { User } from './types';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

interface Database {
  users: User[];
}

function ensureDb(): Database {
  try {
    if (!fs.existsSync(path.dirname(DB_PATH))) {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const empty: Database = { users: [] };
      fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
      return empty;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as Database;
  } catch {
    return { users: [] };
  }
}

function saveDb(db: Database): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export function getAllUsers(): User[] {
  return ensureDb().users;
}

export function getUserById(id: string): User | undefined {
  return ensureDb().users.find((u) => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return ensureDb().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(user: User): User {
  const db = ensureDb();
  db.users.push(user);
  saveDb(db);
  return user;
}

export function updateUser(id: string, updates: Partial<User>): User | null {
  const db = ensureDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  db.users[idx] = { ...db.users[idx], ...updates };
  saveDb(db);
  return db.users[idx];
}
