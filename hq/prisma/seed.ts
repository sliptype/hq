import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const DB_URL = `file:${path.resolve("dev.db")}`;
const adapter = new PrismaBetterSqlite3({ url: DB_URL });
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  console.log("Seeding database...");

  const user = await prisma.user.upsert({
    where: { email: "finnuh@hq.local" },
    update: {},
    create: {
      email: "finnuh@hq.local",
      name: "Sebastian (Finnuh)",
    },
  });

  console.log("Created user:", user.id);

  // Clear existing data for this user
  await prisma.show.deleteMany({ where: { userId: user.id } });
  await prisma.task.deleteMany({ where: { userId: user.id } });
  await prisma.reminder.deleteMany({ where: { userId: user.id } });

  // Sample shows
  await prisma.show.createMany({
    data: [
      {
        userId: user.id,
        title: "Lost Lands Music Festival",
        venue: "Legend Valley",
        city: "Thornville",
        state: "OH",
        date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        setTime: "11:30 PM",
        doorsTime: "4:00 PM",
        type: "festival",
        festival: "Lost Lands",
        status: "confirmed",
        travelRequired: true,
        lodgingStatus: "needed",
        guarantee: 2500,
        paidStatus: "unpaid",
      },
      {
        userId: user.id,
        title: "Prysm Chicago",
        venue: "Prysm Nightclub",
        city: "Chicago",
        state: "IL",
        date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
        setTime: "1:00 AM",
        type: "headline",
        status: "confirmed",
        travelRequired: false,
        lodgingStatus: "not_needed",
        guarantee: 800,
        paidStatus: "partial",
      },
      {
        userId: user.id,
        title: "Club Sevilla",
        venue: "Club Sevilla",
        city: "Orlando",
        state: "FL",
        date: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        setTime: "11:00 PM",
        type: "headline",
        status: "confirmed",
        travelRequired: true,
        lodgingStatus: "unknown",
        guarantee: 1200,
        paidStatus: "unpaid",
      },
    ],
  });

  // Sample tasks
  await prisma.task.createMany({
    data: [
      {
        userId: user.id,
        title: "Finish Track Splitter release notes",
        category: "music",
        priority: "high",
        status: "open",
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        title: "Book hotel for Orlando show",
        category: "touring",
        priority: "urgent",
        status: "open",
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        title: "Send invoice to Prysm",
        category: "business",
        priority: "high",
        status: "open",
      },
      {
        userId: user.id,
        title: "Upload setlist to USB",
        category: "touring",
        priority: "medium",
        status: "open",
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        title: "Renew music liability insurance",
        category: "business",
        priority: "medium",
        status: "open",
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // Sample reminders
  await prisma.reminder.createMany({
    data: [
      {
        userId: user.id,
        title: "Passport renewal",
        category: "legal",
        dueDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        description: "Passport expires in 3 months",
        recurring: false,
      },
      {
        userId: user.id,
        title: "Lease renewal decision",
        category: "personal",
        dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        description: "Current lease ends in 3 months, decide whether to renew",
      },
      {
        userId: user.id,
        title: "Quarterly tax payment",
        category: "finance",
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        recurring: true,
        recurPattern: "quarterly",
      },
      {
        userId: user.id,
        title: "Dog vet appointment",
        category: "personal",
        dueDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
        description: "Annual checkup",
      },
    ],
  });

  console.log("Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
