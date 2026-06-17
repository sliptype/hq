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

  await prisma.reminder.updateMany({
    where: { id, userId: session.user.id },
    data: {
      ...body,
      ...(body.dueDate ? { dueDate: new Date(body.dueDate) } : {}),
    },
  });

  const updated = await prisma.reminder.findUnique({ where: { id } });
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
  await prisma.reminder.deleteMany({ where: { id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
