import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { fetchUpcomingEvents, detectConflicts } from "@/lib/google-calendar";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const days = parseInt(searchParams.get("days") || "30");

  try {
    const events = await fetchUpcomingEvents(session.user.id, days);
    const conflicts = await detectConflicts(events);
    return NextResponse.json({ events, conflicts });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: message, events: [], conflicts: [] },
      { status: message === "No Google account linked" ? 401 : 500 }
    );
  }
}
