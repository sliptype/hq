import { google } from "googleapis";
import { prisma } from "./prisma";

export async function getCalendarClient(userId: string) {
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" },
  });

  if (!account?.access_token) {
    throw new Error("No Google account linked");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: account.access_token,
    refresh_token: account.refresh_token,
    expiry_date: account.expires_at ? account.expires_at * 1000 : undefined,
  });

  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await prisma.account.update({
        where: { id: account.id },
        data: {
          access_token: tokens.access_token,
          expires_at: tokens.expiry_date
            ? Math.floor(tokens.expiry_date / 1000)
            : undefined,
        },
      });
    }
  });

  return google.calendar({ version: "v3", auth: oauth2Client });
}

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end: { dateTime?: string; date?: string; timeZone?: string };
  location?: string;
  status?: string;
  htmlLink?: string;
  colorId?: string;
}

export async function fetchUpcomingEvents(
  userId: string,
  days = 30
): Promise<CalendarEvent[]> {
  try {
    const calendar = await getCalendarClient(userId);
    const now = new Date();
    const future = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const response = await calendar.events.list({
      calendarId: "primary",
      timeMin: now.toISOString(),
      timeMax: future.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 100,
    });

    return (response.data.items || []) as CalendarEvent[];
  } catch {
    return [];
  }
}

export async function detectConflicts(
  events: CalendarEvent[]
): Promise<Array<{ event1: CalendarEvent; event2: CalendarEvent }>> {
  const conflicts: Array<{ event1: CalendarEvent; event2: CalendarEvent }> = [];

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const e1 = events[i];
      const e2 = events[j];

      const start1 = new Date(e1.start.dateTime || e1.start.date || "");
      const end1 = new Date(e1.end?.dateTime || e1.end?.date || "");
      const start2 = new Date(e2.start.dateTime || e2.start.date || "");
      const end2 = new Date(e2.end?.dateTime || e2.end?.date || "");

      if (start1 < end2 && start2 < end1) {
        conflicts.push({ event1: e1, event2: e2 });
      }
    }
  }

  return conflicts;
}

export async function createCalendarEvent(
  userId: string,
  event: {
    summary: string;
    description?: string;
    start: string;
    end: string;
    location?: string;
    colorId?: string;
  }
): Promise<string | null> {
  try {
    const calendar = await getCalendarClient(userId);
    const response = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: event.summary,
        description: event.description,
        start: { dateTime: event.start, timeZone: "America/Chicago" },
        end: { dateTime: event.end, timeZone: "America/Chicago" },
        location: event.location,
        colorId: event.colorId,
      },
    });
    return response.data.id || null;
  } catch {
    return null;
  }
}
