import { Router, type IRouter } from "express";
import { db, habitsTable, completionsTable, coachMessagesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { z } from "zod";

const router: IRouter = Router();

router.get("/ai-coach/history", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const messages = await db.query.coachMessagesTable.findMany({
    where: eq(coachMessagesTable.userId, req.user.id),
    orderBy: (m, { asc }) => [asc(m.createdAt)],
    limit: 50,
  });
  res.json(messages);
});

router.post("/ai-coach/chat", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const schema = z.object({ message: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "message required" });
    return;
  }
  const { message } = parsed.data;
  const userId = req.user.id;

  // Get user's habits and recent completions for context
  const habits = await db.query.habitsTable.findMany({
    where: and(eq(habitsTable.userId, userId), eq(habitsTable.isActive, true)),
  });
  const recentCompletions = await db.query.completionsTable.findMany({
    where: eq(completionsTable.userId, userId),
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    limit: 100,
  });

  // Compute simple stats for context
  const totalHabits = habits.length;
  const completionsByHabit = habits.map(h => {
    const count = recentCompletions.filter(c => c.habitId === h.id).length;
    return `${h.icon} ${h.name} (${h.frequency}): ${count} completions recently`;
  });

  const systemPrompt = `You are an encouraging, knowledgeable AI habit coach for DailyFlow, a habit tracking app. 
The user has ${totalHabits} active habits:
${completionsByHabit.join("\n") || "No habits yet"}

Total recent completions: ${recentCompletions.length}

Your role:
- Give personalized, actionable advice based on their specific habits
- Be warm, motivating, and concise
- Reference their actual habits by name when relevant
- Suggest habit formation strategies, streaks, and consistency tips
- Help them stay accountable and celebrate progress
- Answer questions about habit science and psychology
- Keep responses under 200 words unless the user asks for detail`;

  // Get conversation history for context
  const history = await db.query.coachMessagesTable.findMany({
    where: eq(coachMessagesTable.userId, userId),
    orderBy: (m, { desc }) => [desc(m.createdAt)],
    limit: 10,
  });
  const historyMessages = history.reverse().map(m => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  // Save user message
  await db.insert(coachMessagesTable).values({ userId, role: "user", content: message });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        ...historyMessages,
        { role: "user", content: message },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Save assistant message
    await db.insert(coachMessagesTable).values({ userId, role: "assistant", content: fullResponse });
  } catch (err) {
    req.log.error({ err }, "AI coach error");
  }

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

export default router;
