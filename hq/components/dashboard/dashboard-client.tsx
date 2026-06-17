"use client";

import { useState } from "react";
import { format, differenceInDays } from "date-fns";
import {
  Zap, MapPin, Plane, CheckSquare, Bell, AlertTriangle,
  RefreshCw, Calendar, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, lodgingColor, priorityColor, statusColor } from "@/lib/utils";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

interface Show {
  id: string;
  title: string;
  venue: string | null;
  city: string | null;
  state: string | null;
  date: string;
  status: string;
  lodgingStatus: string;
  travelRequired: boolean;
}

interface Task {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  category: string;
}

interface Reminder {
  id: string;
  title: string;
  dueDate: string;
  category: string;
}

interface TravelItem {
  id: string;
  title: string;
  type: string;
  departureTime: string | null;
  departurePlace: string | null;
  arrivalPlace: string | null;
  status: string;
}

interface Props {
  todayFormatted: string;
  upcomingShows: Show[];
  openTasks: Task[];
  reminders: Reminder[];
  travelItems: TravelItem[];
  missingLogistics: Show[];
}

export function DashboardClient({
  todayFormatted,
  upcomingShows,
  openTasks,
  reminders,
  travelItems,
  missingLogistics,
}: Props) {
  const [briefing, setBriefing] = useState<string | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingType, setBriefingType] = useState<"daily" | "weekly">("daily");

  async function loadBriefing(type: "daily" | "weekly" = "daily") {
    setBriefingLoading(true);
    setBriefingType(type);
    setBriefing(null);
    try {
      const res = await fetch(`/api/briefing?type=${type}`);
      const data = await res.json();
      setBriefing(data.content || data.error);
    } catch {
      setBriefing("Failed to load briefing. Make sure your OpenAI API key is configured.");
    } finally {
      setBriefingLoading(false);
    }
  }

  const urgentTasks = openTasks.filter(
    (t) => t.priority === "urgent" || t.priority === "high"
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">{todayFormatted}</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {upcomingShows.length} upcoming show{upcomingShows.length !== 1 ? "s" : ""} &middot;{" "}
            {urgentTasks.length} urgent task{urgentTasks.length !== 1 ? "s" : ""} &middot;{" "}
            {missingLogistics.length > 0 && (
              <span className="text-orange-400">{missingLogistics.length} logistics gap{missingLogistics.length !== 1 ? "s" : ""}</span>
            )}
            {missingLogistics.length === 0 && "logistics all clear"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadBriefing("daily")}
            disabled={briefingLoading}
          >
            <Zap className="w-3.5 h-3.5" />
            Daily Brief
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadBriefing("weekly")}
            disabled={briefingLoading}
          >
            <Calendar className="w-3.5 h-3.5" />
            Weekly Plan
          </Button>
        </div>
      </div>

      {/* AI Briefing */}
      {(briefing || briefingLoading) && (
        <Card className="border-violet-500/20 bg-violet-950/10">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-violet-400 pulse-dot" />
                <CardTitle className="text-violet-300">
                  {briefingType === "weekly" ? "Weekly Planning" : "Daily Briefing"} — HQ
                </CardTitle>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => loadBriefing(briefingType)}
                disabled={briefingLoading}
              >
                <RefreshCw className={cn("w-3.5 h-3.5", briefingLoading && "animate-spin")} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {briefingLoading ? (
              <div className="flex items-center gap-2 text-sm text-zinc-500">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Generating briefing...
              </div>
            ) : (
              <div className="prose-hq text-sm">
                <ReactMarkdown>{briefing || ""}</ReactMarkdown>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Alert: Missing logistics */}
      {missingLogistics.length > 0 && (
        <Card className="border-orange-500/20 bg-orange-950/10">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-orange-300">Logistics gaps detected</p>
                <ul className="mt-1 space-y-1">
                  {missingLogistics.map((s) => (
                    <li key={s.id} className="text-xs text-zinc-400">
                      <span className="text-zinc-300 font-medium">{s.title}</span>{" "}
                      ({format(new Date(s.date), "MMM d")}) —{" "}
                      {[
                        !s.venue ? "missing venue" : null,
                        !s.city ? "missing city" : null,
                        (s.lodgingStatus === "unknown" || s.lodgingStatus === "needed") ? "lodging unconfirmed" : null,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Upcoming Shows"
          value={upcomingShows.length}
          sub="next 30 days"
          icon={<MapPin className="w-4 h-4 text-violet-400" />}
          href="/shows"
        />
        <StatCard
          label="Travel Items"
          value={travelItems.length}
          sub="booked"
          icon={<Plane className="w-4 h-4 text-blue-400" />}
          href="/travel"
        />
        <StatCard
          label="Open Tasks"
          value={openTasks.length}
          sub={urgentTasks.length > 0 ? `${urgentTasks.length} urgent` : "no urgent"}
          icon={<CheckSquare className="w-4 h-4 text-green-400" />}
          href="/tasks"
          subColor={urgentTasks.length > 0 ? "text-orange-400" : undefined}
        />
        <StatCard
          label="Reminders"
          value={reminders.length}
          sub="next 30 days"
          icon={<Bell className="w-4 h-4 text-yellow-400" />}
          href="/reminders"
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Upcoming Shows */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Shows</CardTitle>
              <Link href="/shows" className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                View all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingShows.length === 0 ? (
              <EmptyState message="No upcoming shows" />
            ) : (
              <div className="space-y-3">
                {upcomingShows.map((show) => {
                  const daysUntil = differenceInDays(new Date(show.date), new Date());
                  return (
                    <div key={show.id} className="flex items-center gap-3">
                      <div className="text-center w-10 flex-shrink-0">
                        <div className="text-xs text-zinc-500">{format(new Date(show.date), "MMM").toUpperCase()}</div>
                        <div className="text-lg font-bold text-zinc-100 leading-none">{format(new Date(show.date), "d")}</div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-zinc-100 truncate">{show.title}</div>
                        <div className="text-xs text-zinc-500 truncate">
                          {show.venue || "Venue TBD"} · {show.city || "City TBD"}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Badge
                          className={cn("text-xs", lodgingColor(show.lodgingStatus))}
                        >
                          {show.lodgingStatus === "booked" ? "hotel ✓" : show.lodgingStatus === "not_needed" ? "local" : "hotel?"}
                        </Badge>
                        {daysUntil <= 7 && (
                          <Badge variant="warning">
                            {daysUntil === 0 ? "today" : `${daysUntil}d`}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Open Tasks */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Priority Tasks</CardTitle>
              <Link href="/tasks" className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                View all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {openTasks.length === 0 ? (
              <EmptyState message="No open tasks" />
            ) : (
              <div className="space-y-2">
                {openTasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-3">
                    <div className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", {
                      "bg-red-400": task.priority === "urgent",
                      "bg-orange-400": task.priority === "high",
                      "bg-yellow-400": task.priority === "medium",
                      "bg-zinc-500": task.priority === "low",
                    })} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-zinc-200 truncate">{task.title}</div>
                      {task.dueDate && (
                        <div className="text-xs text-zinc-500">
                          Due {format(new Date(task.dueDate), "MMM d")}
                        </div>
                      )}
                    </div>
                    <Badge className={cn("text-xs flex-shrink-0", priorityColor(task.priority))}>
                      {task.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Travel */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Travel</CardTitle>
              <Link href="/travel" className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                View all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {travelItems.length === 0 ? (
              <EmptyState message="No travel booked" />
            ) : (
              <div className="space-y-3">
                {travelItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <TravelIcon type={item.type} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">{item.title}</div>
                      <div className="text-xs text-zinc-500 truncate">
                        {item.departureTime
                          ? format(new Date(item.departureTime), "MMM d, h:mm a")
                          : "Time TBD"}
                        {item.departurePlace && ` · ${item.departurePlace}`}
                      </div>
                    </div>
                    <Badge
                      variant={item.status === "confirmed" ? "success" : "warning"}
                      className="flex-shrink-0 text-xs"
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reminders */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Reminders</CardTitle>
              <Link href="/reminders" className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                View all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {reminders.length === 0 ? (
              <EmptyState message="No upcoming reminders" />
            ) : (
              <div className="space-y-2">
                {reminders.map((reminder) => {
                  const daysUntil = differenceInDays(new Date(reminder.dueDate), new Date());
                  return (
                    <div key={reminder.id} className="flex items-center gap-3">
                      <Bell className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-zinc-200 truncate">{reminder.title}</div>
                        <div className="text-xs text-zinc-500">
                          {format(new Date(reminder.dueDate), "MMM d, yyyy")}
                        </div>
                      </div>
                      {daysUntil <= 7 && (
                        <Badge variant="warning" className="flex-shrink-0 text-xs">
                          {daysUntil === 0 ? "today" : `${daysUntil}d`}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  href,
  subColor,
}: {
  label: string;
  value: number;
  sub: string;
  icon: React.ReactNode;
  href: string;
  subColor?: string;
}) {
  return (
    <Link href={href}>
      <Card className="hover:border-zinc-700 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            {icon}
            <span className="text-2xl font-bold text-zinc-100">{value}</span>
          </div>
          <div className="text-sm font-medium text-zinc-300">{label}</div>
          <div className={cn("text-xs mt-0.5", subColor || "text-zinc-500")}>{sub}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-6 text-center text-sm text-zinc-600">{message}</div>
  );
}

function TravelIcon({ type }: { type: string }) {
  const icons: Record<string, string> = {
    flight: "✈",
    hotel: "🏨",
    car_rental: "🚗",
    train: "🚄",
    ground_transport: "🚐",
  };
  return (
    <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-base flex-shrink-0">
      {icons[type] || "🗺"}
    </div>
  );
}
