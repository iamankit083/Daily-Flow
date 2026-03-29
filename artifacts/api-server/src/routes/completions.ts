import { Router, type IRouter } from "express";
import { db, habitsTable, completionsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

router.get("/completions/today", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const today = getTodayDate();
  const completions = await db.query.completionsTable.findMany({
    where: and(
      eq(completionsTable.userId, req.user.id),
      sql`${completionsTable.completedDate}::text = ${today}`
    ),
  });
  res.json(completions);
});

router.post("/completions/toggle", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const schema = z.object({ habitId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "habitId required" });
    return;
  }
  const { habitId } = parsed.data;
  const today = getTodayDate();

  const existing = await db.query.completionsTable.findFirst({
    where: and(
      eq(completionsTable.habitId, habitId),
      eq(completionsTable.userId, req.user.id),
      sql`${completionsTable.completedDate}::text = ${today}`
    ),
  });

  if (existing) {
    await db.delete(completionsTable).where(eq(completionsTable.id, existing.id));
    res.json({ completed: false, completion: null });
  } else {
    const [completion] = await db.insert(completionsTable).values({
      habitId,
      userId: req.user.id,
      completedDate: today,
    }).returning();
    res.json({ completed: true, completion });
  }
});

router.get("/completions/heatmap", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Get last 365 days of completions
  const result = await db.execute(sql`
    SELECT 
      c.completed_date::text as date,
      COUNT(c.id)::int as count,
      (SELECT COUNT(*)::int FROM habits h WHERE h.user_id = ${req.user.id} AND h.is_active = true AND h.frequency = 'daily') as total
    FROM completions c
    WHERE c.user_id = ${req.user.id}
      AND c.completed_date >= CURRENT_DATE - INTERVAL '365 days'
    GROUP BY c.completed_date
    ORDER BY c.completed_date ASC
  `);

  res.json(result.rows);
});

export default router;
