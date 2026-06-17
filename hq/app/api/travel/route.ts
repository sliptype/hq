import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const travelItems = await prisma.travelItem.findMany({
    where: { userId: session.user.id, status: { not: "cancelled" } },
    include: { show: { select: { title: true, city: true, date: true } } },
    orderBy: { departureTime: "asc" },
  });

  return NextResponse.json(travelItems);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const travel = await prisma.travelItem.create({
      data: {
        ...body,
        userId: session.user.id,
        ...(body.departureTime ? { departureTime: new Date(body.departureTime) } : {}),
        ...(body.arrivalTime ? { arrivalTime: new Date(body.arrivalTime) } : {}),
        ...(body.checkIn ? { checkIn: new Date(body.checkIn) } : {}),
        ...(body.checkOut ? { checkOut: new Date(body.checkOut) } : {}),
      },
    });
    return NextResponse.json(travel, { status: 201 });
  } catch (error) {
    console.error("Create travel error:", error);
    return NextResponse.json({ error: "Failed to create travel item" }, { status: 500 });
  }
}
