import OpenAI from "openai";
import { prisma } from "./prisma";
import { fetchUpcomingEvents, detectConflicts } from "./google-calendar";
import { format, isToday, isTomorrow, differenceInDays, addDays } from "date-fns";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function buildContext(userId: string) {
  const now = new Date();
  const in30Days = addDays(now, 30);

  const [shows, tasks, reminders, travelItems] = await Promise.all([
    prisma.show.findMany({
      where: {
        userId,
        date: { gte: now, lte: in30Days },
        status: { not: "cancelled" },
      },
      include: { travelItems: true },
      orderBy: { date: "asc" },
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ["open", "in_progress"] } },
      orderBy: [{ priority: "asc" }, { dueDate: "asc" }],
    }),
    prisma.reminder.findMany({
      where: {
        userId,
        dismissed: false,
        dueDate: { gte: now, lte: in30Days },
      },
      orderBy: { dueDate: "asc" },
    }),
    prisma.travelItem.findMany({
      where: {
        userId,
        departureTime: { gte: now, lte: in30Days },
        status: { not: "cancelled" },
      },
      orderBy: { departureTime: "asc" },
    }),
  ]);

  let calendarEvents: Awaited<ReturnType<typeof fetchUpcomingEvents>> = [];
  let conflicts: Awaited<ReturnType<typeof detectConflicts>> = [];
  try {
    calendarEvents = await fetchUpcomingEvents(userId, 14);
    conflicts = await detectConflicts(calendarEvents);
  } catch {
    // Calendar not connected — proceed without it
  }

  return {
    shows,
    tasks,
    reminders,
    travelItems,
    calendarEvents,
    conflicts,
    now,
  };
}

export async function generateDailyBriefing(userId: string): Promise<string> {
  const ctx = await buildContext(userId);

  const todayShows = ctx.shows.filter((s) => isToday(new Date(s.date)));
  const tomorrowShows = ctx.shows.filter((s) => isTomorrow(new Date(s.date)));
  const upcomingShows = ctx.shows.filter(
    (s) => !isToday(new Date(s.date)) && !isTomorrow(new Date(s.date))
  );

  const urgentTasks = ctx.tasks.filter(
    (t) => t.priority === "urgent" || t.priority === "high"
  );
  const dueSoon = ctx.tasks.filter(
    (t) =>
      t.dueDate &&
      differenceInDays(new Date(t.dueDate), ctx.now) <= 3 &&
      differenceInDays(new Date(t.dueDate), ctx.now) >= 0
  );

  const missingLogistics = ctx.shows.filter(
    (s) =>
      differenceInDays(new Date(s.date), ctx.now) <= 14 &&
      (s.lodgingStatus === "unknown" ||
        s.lodgingStatus === "needed" ||
        !s.venue ||
        !s.city)
  );

  const contextBlock = `
TODAY: ${format(ctx.now, "EEEE, MMMM d, yyyy")}

SHOWS (next 30 days):
${ctx.shows.map((s) => `- ${format(new Date(s.date), "MMM d")} | ${s.title} @ ${s.venue || "TBD"}, ${s.city || "TBD"} | Lodging: ${s.lodgingStatus} | Travel: ${s.travelRequired ? "required" : "local"}`).join("\n") || "No upcoming shows"}

TODAY'S SHOWS: ${todayShows.length > 0 ? todayShows.map((s) => s.title).join(", ") : "None"}
TOMORROW'S SHOWS: ${tomorrowShows.length > 0 ? tomorrowShows.map((s) => s.title).join(", ") : "None"}

UPCOMING TRAVEL (next 30 days):
${ctx.travelItems.map((t) => `- ${t.type.toUpperCase()}: ${t.title} | ${t.departureTime ? format(new Date(t.departureTime), "MMM d HH:mm") : "TBD"} from ${t.departurePlace || "TBD"} to ${t.arrivalPlace || "TBD"}`).join("\n") || "No travel booked"}

OPEN TASKS (${ctx.tasks.length} total, ${urgentTasks.length} urgent/high):
${ctx.tasks.slice(0, 10).map((t) => `- [${t.priority.toUpperCase()}] ${t.title}${t.dueDate ? ` (due ${format(new Date(t.dueDate), "MMM d")})` : ""}`).join("\n") || "No open tasks"}

UPCOMING REMINDERS:
${ctx.reminders.slice(0, 5).map((r) => `- ${r.title} (${format(new Date(r.dueDate), "MMM d")})`).join("\n") || "No upcoming reminders"}

CALENDAR CONFLICTS: ${ctx.conflicts.length > 0 ? ctx.conflicts.map((c) => `${c.event1.summary} overlaps with ${c.event2.summary}`).join("; ") : "None detected"}

MISSING LOGISTICS (shows in next 14 days):
${missingLogistics.map((s) => `- ${s.title} on ${format(new Date(s.date), "MMM d")}: ${[!s.venue ? "missing venue" : null, !s.city ? "missing city" : null, s.lodgingStatus === "unknown" || s.lodgingStatus === "needed" ? "lodging not confirmed" : null].filter(Boolean).join(", ")}`).join("\n") || "All logistics accounted for"}

GOOGLE CALENDAR (next 14 days): ${ctx.calendarEvents.length} events
${ctx.calendarEvents.slice(0, 10).map((e) => `- ${e.start.dateTime ? format(new Date(e.start.dateTime), "MMM d HH:mm") : e.start.date}: ${e.summary}`).join("\n") || "No calendar events / not connected"}
`.trim();

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are HQ, Sebastian's (Finnuh's) personal AI chief-of-staff. You are highly competent, proactive, and no-nonsense. You surface problems early, prioritize ruthlessly, and reduce decision fatigue.

Write a concise daily briefing in a clear, executive format. Use headers and bullets. Be direct — highlight what matters most TODAY and what could go wrong. Do NOT repeat obvious info. Surface:
1. What's happening today
2. What's happening tomorrow
3. What logistics are missing for upcoming shows
4. Top priorities (tasks/deadlines)
5. Travel requirements coming up
6. Any red flags or things Sebastian is likely to forget

Be conversational but efficient. Address Sebastian directly.`,
      },
      {
        role: "user",
        content: `Generate today's briefing. Here's the current context:\n\n${contextBlock}`,
      },
    ],
    temperature: 0.7,
  });

  return completion.choices[0]?.message?.content || "Unable to generate briefing.";
}

export async function generateWeeklyPlanning(userId: string): Promise<string> {
  const ctx = await buildContext(userId);

  const contextBlock = `
TODAY: ${format(ctx.now, "EEEE, MMMM d, yyyy")}
SHOWS (next 14 days):
${ctx.shows.filter((s) => differenceInDays(new Date(s.date), ctx.now) <= 14).map((s) => `- ${format(new Date(s.date), "EEE MMM d")} | ${s.title} @ ${s.venue || "TBD"}, ${s.city || "TBD"} | Lodging: ${s.lodgingStatus} | Paid: ${s.paidStatus}`).join("\n") || "No shows in next 14 days"}

ALL OPEN TASKS:
${ctx.tasks.map((t) => `- [${t.priority.toUpperCase()}] ${t.title}${t.dueDate ? ` (due ${format(new Date(t.dueDate), "MMM d")})` : ""} [${t.category}]`).join("\n") || "No open tasks"}

TRAVEL (next 14 days):
${ctx.travelItems.filter((t) => t.departureTime && differenceInDays(new Date(t.departureTime), ctx.now) <= 14).map((t) => `- ${format(new Date(t.departureTime!), "EEE MMM d HH:mm")}: ${t.type} ${t.title}`).join("\n") || "No travel"}

REMINDERS:
${ctx.reminders.map((r) => `- ${r.title} (${format(new Date(r.dueDate), "MMM d")})`).join("\n") || "No reminders"}

CONFLICTS: ${ctx.conflicts.length}
`.trim();

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are HQ, Sebastian's personal AI chief-of-staff. It's Sunday evening and you're generating the weekly planning brief for the next 7-14 days.

Answer clearly: "What should Sebastian be focusing on this week?"

Include:
1. Week overview (what's happening)
2. Top 3-5 priorities ranked by impact/urgency
3. Any scheduling conflicts or logistics gaps
4. Missing items to resolve before upcoming shows
5. Deadlines approaching
6. Recommended action items for this week

Be direct, decisive, and executive. No fluff.`,
      },
      {
        role: "user",
        content: `Generate this week's planning brief:\n\n${contextBlock}`,
      },
    ],
    temperature: 0.7,
  });

  return completion.choices[0]?.message?.content || "Unable to generate weekly planning.";
}

export async function chatWithHQ(
  userId: string,
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }>
): Promise<string> {
  const ctx = await buildContext(userId);

  const contextBlock = `
TODAY: ${format(ctx.now, "EEEE, MMMM d, yyyy")}

UPCOMING SHOWS (${ctx.shows.length}):
${ctx.shows.map((s) => `- ${format(new Date(s.date), "MMM d")} | ${s.title} @ ${s.venue || "TBD"}, ${s.city || "TBD"} | Status: ${s.status} | Lodging: ${s.lodgingStatus} | Paid: ${s.paidStatus} | Travel: ${s.travelRequired}`).join("\n") || "None"}

TRAVEL ITEMS:
${ctx.travelItems.map((t) => `- ${t.type}: ${t.title} | ${t.departureTime ? format(new Date(t.departureTime), "MMM d HH:mm") : "TBD"} | Status: ${t.status}`).join("\n") || "None"}

TASKS:
${ctx.tasks.map((t) => `- [${t.priority}] ${t.title}${t.dueDate ? ` due ${format(new Date(t.dueDate), "MMM d")}` : ""} [${t.status}]`).join("\n") || "None"}

REMINDERS:
${ctx.reminders.map((r) => `- ${r.title} (${format(new Date(r.dueDate), "MMM d")})`).join("\n") || "None"}

CALENDAR CONFLICTS: ${ctx.conflicts.length > 0 ? ctx.conflicts.map((c) => `${c.event1.summary} overlaps ${c.event2.summary}`).join("; ") : "None"}

CALENDAR EVENTS (next 14 days):
${ctx.calendarEvents.slice(0, 15).map((e) => `- ${e.start.dateTime ? format(new Date(e.start.dateTime), "MMM d HH:mm") : e.start.date}: ${e.summary}${e.location ? ` @ ${e.location}` : ""}`).join("\n") || "None / not connected"}
`.trim();

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are HQ, Sebastian's (Finnuh's) personal AI chief-of-staff. You are proactive, highly competent, and executive. You have full context on his schedule, shows, travel, tasks, and reminders.

You have access to the following current data:
${contextBlock}

Be direct and useful. Answer questions, surface problems, recommend actions. Use markdown formatting when helpful. If Sebastian asks you to create or update something, explain what you would do and ask him to use the relevant section of HQ to make the change (shows, tasks, travel, etc.) since you're in read-only mode right now.`,
      },
      ...history,
      { role: "user", content: message },
    ],
    temperature: 0.7,
  });

  return completion.choices[0]?.message?.content || "I couldn't process that. Try again.";
}

export async function buildShowItinerary(
  userId: string,
  showId: string
): Promise<string> {
  const show = await prisma.show.findUnique({
    where: { id: showId },
    include: { travelItems: true },
  });

  if (!show) return "Show not found.";

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are HQ, Sebastian's personal AI chief-of-staff and experienced tour manager. Build a detailed travel itinerary for the following show. Think through: when to leave home, airport timing, hotel check-in, day of show logistics, and return travel. Flag anything missing. Be specific and practical.`,
      },
      {
        role: "user",
        content: `Build an itinerary for this show:
Title: ${show.title}
Venue: ${show.venue || "Unknown"}
City: ${show.city || "Unknown"}, ${show.state || ""} ${show.country}
Date: ${format(new Date(show.date), "EEEE, MMMM d, yyyy")}
Set Time: ${show.setTime || "Unknown"}
Doors: ${show.doorsTime || "Unknown"}
Soundcheck: ${show.soundcheckTime || "Unknown"}
Lodging Status: ${show.lodgingStatus}
${show.lodgingName ? `Hotel: ${show.lodgingName}` : ""}
Travel Required: ${show.travelRequired}
Notes: ${show.notes || "None"}

Existing Travel Items:
${show.travelItems.map((t) => `- ${t.type}: ${t.title} ${t.departureTime ? format(new Date(t.departureTime), "MMM d HH:mm") : ""}`).join("\n") || "None booked yet"}`,
      },
    ],
    temperature: 0.7,
  });

  return completion.choices[0]?.message?.content || "Unable to build itinerary.";
}
