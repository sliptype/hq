import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildShowItinerary } from "@/lib/hq-agent";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const show = await prisma.show.findFirst({
    where: { id, userId: session.user.id },
    include: { travelItems: true },
  });

  if (!show) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(show);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const show = await prisma.show.updateMany({
    where: { id, userId: session.user.id },
    data: {
      ...body,
      ...(body.date ? { date: new Date(body.date) } : {}),
    },
  });

  if (show.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.show.findUnique({
    where: { id },
    include: { travelItems: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.show.deleteMany({ where: { id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { action } = await request.json();

  if (action === "itinerary") {
    const itinerary = await buildShowItinerary(session.user.id, id);
    return NextResponse.json({ itinerary });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
