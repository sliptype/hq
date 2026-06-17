import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { format, addDays } from "date-fns";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const now = new Date();
  const in7Days = addDays(now, 7);
  const in30Days = addDays(now, 30);

  const [upcomingShows, openTasks, reminders, travelItems] = await Promise.all([
    prisma.show.findMany({
      where: { userId, date: { gte: now, lte: in30Days }, status: { not: "cancelled" } },
      orderBy: { date: "asc" },
      take: 5,
    }),
    prisma.task.findMany({
      where: { userId, status: { in: ["open", "in_progress"] } },
      orderBy: [{ priority: "asc" }, { dueDate: "asc" }],
      take: 8,
    }),
    prisma.reminder.findMany({
      where: { userId, dismissed: false, dueDate: { gte: now, lte: in30Days } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.travelItem.findMany({
      where: { userId, departureTime: { gte: now, lte: in30Days }, status: { not: "cancelled" } },
      orderBy: { departureTime: "asc" },
      take: 5,
    }),
  ]);

  const missingLogistics = upcomingShows.filter(
    (s) =>
      (new Date(s.date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24) <= 14 &&
      (s.lodgingStatus === "unknown" || s.lodgingStatus === "needed" || !s.venue || !s.city)
  );

  const todayFormatted = format(now, "EEEE, MMMM d");

  return (
    <DashboardClient
      todayFormatted={todayFormatted}
      upcomingShows={JSON.parse(JSON.stringify(upcomingShows))}
      openTasks={JSON.parse(JSON.stringify(openTasks))}
      reminders={JSON.parse(JSON.stringify(reminders))}
      travelItems={JSON.parse(JSON.stringify(travelItems))}
      missingLogistics={JSON.parse(JSON.stringify(missingLogistics))}
    />
  );
}
