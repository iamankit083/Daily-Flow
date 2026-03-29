import { db, usersTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(candidate, "hex"));
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  const expire = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  await db.insert(sessionsTable).values({
    sid: token,
    sess: { userId },
    expire,
  });
  return token;
}

export async function getUserFromToken(token: string): Promise<typeof usersTable.$inferSelect | null> {
  const session = await db.query.sessionsTable.findFirst({
    where: (s, { eq, gt }) => eq(s.sid, token) && gt(s.expire, new Date()),
  });
  if (!session) return null;
  const sess = session.sess as { userId: string };
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, sess.userId),
  });
  return user ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  const { sql } = await import("drizzle-orm");
  await db.delete(sessionsTable).where(sql`${sessionsTable.sid} = ${token}`);
}
