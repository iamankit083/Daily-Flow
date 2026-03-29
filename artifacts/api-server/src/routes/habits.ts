import { Router, type IRouter } from "express";
import { db, habitsTable, completionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const createHabitSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  frequency: z.enum(["daily", "weekly"]),
  color: z.string(),
  icon: z.string(),
  targetDays: z.array(z.number()).optional(),
});

const updateHabitSchema = createHabitSchema.partial().extend({
  isActive: z.boolean().optional(),
});

router.get("/habits", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const habits = await db.query.habitsTable.findMany({
    where: eq(habitsTable.userId, req.user.id),
    orderBy: (h, { asc }) => [asc(h.createdAt)],
  });
  res.json(habits);
});

router.post("/habits", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = createHabitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { targetDays, ...data } = parsed.data;
  const [habit] = await db.insert(habitsTable).values({
    ...data,
    userId: req.user.id,
  }).returning();
  res.status(201).json(habit);
});

router.put("/habits/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { id } = req.params;
  const parsed = updateHabitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { targetDays, ...data } = parsed.data;
  const [habit] = await db.update(habitsTable)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(habitsTable.id, id), eq(habitsTable.userId, req.user.id)))
    .returning();
  if (!habit) {
    res.status(404).json({ error: "Habit not found" });
    return;
  }
  res.json(habit);
});

router.delete("/habits/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { id } = req.params;
  await db.delete(habitsTable).where(and(eq(habitsTable.id, id), eq(habitsTable.userId, req.user.id)));
  res.json({ success: true });
});

export default router;
