import { Router, type IRouter } from "express";
import { db, habitsTable, completionsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router: IRouter = Router();

function calcStreak(dates: string[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };
  const sorted = [...new Set(dates)].sort().reverse();
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  let current = 0;
  let longest = 0;
  let streak = 0;
  let expected = sorted[0] === today || sorted[0] === yesterday ? sorted[0] : null;

  for (const date of sorted) {
    if (date === expected) {
      streak++;
      const d = new Date(expected);
      d.setDate(d.getDate() - 1);
      expected = d.toISOString().split("T")[0];
      if (streak > longest) longest = streak;
    } else {
      if (current === 0) current = streak;
      streak = 1;
      const d = new Date(date);
      d.setDate(d.getDate() - 1);
      expected = d.toISOString().split("T")[0];
    }
  }
  if (current === 0) current = streak;
  if (streak > longest) longest = streak;
  return { current, longest };
}

router.get("/analytics/streaks", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const completions = await db.query.completionsTable.findMany({
    where: eq(completionsTable.userId, req.user.id),
  });

  const habits = await db.query.habitsTable.findMany({
    where: and(eq(habitsTable.userId, req.user.id), eq(habitsTable.isActive, true)),
  });

  // Overall streak based on days where at least one habit was completed
  const dateSet = completions.map(c => String(c.completedDate));
  const { current: currentStreak, longest: longestStreak } = calcStreak(dateSet);

  const totalCompletions = completions.length;
  const activeDays = new Set(dateSet).size;
  const daysSinceFirst = completions.length > 0
    ? Math.max(1, Math.floor((Date.now() - new Date(completions[0].createdAt).getTime()) / 86400000))
    : 1;
  const completionRate = Math.round((activeDays / daysSinceFirst) * 100);

  const habitStreaks = habits.map(habit => {
    const habitDates = completions.filter(c => c.habitId === habit.id).map(c => String(c.completedDate));
    const { current, longest } = calcStreak(habitDates);
    return {
      habitId: habit.id,
      habitName: habit.name,
      currentStreak: current,
      longestStreak: longest,
      color: habit.color,
      icon: habit.icon,
    };
  });

  res.json({ currentStreak, longestStreak, totalCompletions, completionRate, habitStreaks });
});

router.get("/analytics/weekly", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const result = await db.execute(sql`
    WITH days AS (
      SELECT generate_series(
        CURRENT_DATE - INTERVAL '6 days',
        CURRENT_DATE,
        '1 day'::interval
      )::date as day
    ),
    habit_count AS (
      SELECT COUNT(*)::int as total FROM habits 
      WHERE user_id = ${req.user.id} AND is_active = true
    ),
    daily_completions AS (
      SELECT completed_date::date as day, COUNT(*)::int as completed
      FROM completions
      WHERE user_id = ${req.user.id}
        AND completed_date >= CURRENT_DATE - INTERVAL '6 days'
      GROUP BY completed_date::date
    )
    SELECT 
      to_char(d.day, 'Dy') as day,
      COALESCE(dc.completed, 0) as completed,
      (SELECT total FROM habit_count) as total
    FROM days d
    LEFT JOIN daily_completions dc ON dc.day = d.day
    ORDER BY d.day ASC
  `);

  res.json(result.rows);
});

router.get("/analytics/habit-progress", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const habits = await db.query.habitsTable.findMany({
    where: and(eq(habitsTable.userId, req.user.id), eq(habitsTable.isActive, true)),
  });

  const completions = await db.query.completionsTable.findMany({
    where: eq(completionsTable.userId, req.user.id),
  });

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const progress = habits.map(habit => {
    const habitCompletions = completions.filter(c => c.habitId === habit.id);
    const last30Days = 30;
    const completedDays = new Set(habitCompletions.map(c => String(c.completedDate))).size;
    const completionRate = Math.round((completedDays / last30Days) * 100);

    // Weekly data for last 7 days
    const weeklyData = days.map((day, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const dateStr = date.toISOString().split("T")[0];
      const completed = habitCompletions.filter(c => String(c.completedDate) === dateStr).length;
      return { day, completed, total: 1 };
    });

    return {
      habitId: habit.id,
      habitName: habit.name,
      color: habit.color,
      completionRate,
      weeklyData,
    };
  });

  res.json(progress);
});

export default router;
