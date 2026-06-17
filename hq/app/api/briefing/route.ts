import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { generateDailyBriefing, generateWeeklyPlanning } from "@/lib/hq-agent";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "daily";

  try {
    const content =
      type === "weekly"
        ? await generateWeeklyPlanning(session.user.id)
        : await generateDailyBriefing(session.user.id);

    await prisma.briefingLog.create({
      data: {
        userId: session.user.id,
        date: new Date(),
        content,
        type,
      },
    });

    return NextResponse.json({ content });
  } catch (error) {
    console.error("Briefing error:", error);
    return NextResponse.json(
      { error: "Failed to generate briefing" },
      { status: 500 }
    );
  }
}
