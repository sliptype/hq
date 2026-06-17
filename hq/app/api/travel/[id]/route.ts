import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  await prisma.travelItem.updateMany({
    where: { id, userId: session.user.id },
    data: {
      ...body,
      ...(body.departureTime ? { departureTime: new Date(body.departureTime) } : {}),
      ...(body.arrivalTime ? { arrivalTime: new Date(body.arrivalTime) } : {}),
      ...(body.checkIn ? { checkIn: new Date(body.checkIn) } : {}),
      ...(body.checkOut ? { checkOut: new Date(body.checkOut) } : {}),
    },
  });

  const updated = await prisma.travelItem.findUnique({ where: { id } });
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
  await prisma.travelItem.deleteMany({ where: { id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
