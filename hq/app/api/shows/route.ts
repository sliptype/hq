import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter") || "upcoming";

  const now = new Date();

  const where =
    filter === "past"
      ? { userId: session.user.id, date: { lt: now } }
      : filter === "all"
      ? { userId: session.user.id }
      : { userId: session.user.id, date: { gte: now } };

  const shows = await prisma.show.findMany({
    where,
    include: { travelItems: true },
    orderBy: { date: filter === "past" ? "desc" : "asc" },
  });

  return NextResponse.json(shows);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const show = await prisma.show.create({
      data: {
        ...body,
        userId: session.user.id,
        date: new Date(body.date),
      },
    });
    return NextResponse.json(show, { status: 201 });
  } catch (error) {
    console.error("Create show error:", error);
    return NextResponse.json({ error: "Failed to create show" }, { status: 500 });
  }
}
