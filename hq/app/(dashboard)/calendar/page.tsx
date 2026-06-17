"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Calendar, AlertTriangle, RefreshCw, MapPin, Link2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  location?: string;
  htmlLink?: string;
}

interface Conflict {
  event1: CalendarEvent;
  event2: CalendarEvent;
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(14);

  async function fetchCalendar() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/calendar?days=${days}`);
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setEvents([]);
        setConflicts([]);
      } else {
        setEvents(data.events || []);
        setConflicts(data.conflicts || []);
      }
    } catch {
      setError("Failed to load calendar");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchCalendar(); }, [days]);

  // Group events by date
  const grouped = events.reduce((acc, event) => {
    const dateStr = event.start.dateTime
      ? format(new Date(event.start.dateTime), "yyyy-MM-dd")
      : event.start.date || "";
    if (!acc[dateStr]) acc[dateStr] = [];
    acc[dateStr].push(event);
    return acc;
  }, {} as Record<string, CalendarEvent[]>);

  const sortedDates = Object.keys(grouped).sort();

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Google Calendar</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {events.length} event{events.length !== 1 ? "s" : ""} · {conflicts.length} conflict{conflicts.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 text-xs transition-colors ${
                  days === d ? "bg-zinc-700 text-zinc-100" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={fetchCalendar}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading calendar...
        </div>
      ) : error ? (
        <Card className="border-yellow-500/20 bg-yellow-950/10">
          <CardContent className="py-8 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-yellow-400 mx-auto" />
            <p className="text-yellow-300 text-sm font-medium">
              {error === "No Google account linked"
                ? "Google Calendar not connected"
                : error}
            </p>
            <p className="text-zinc-500 text-xs max-w-sm mx-auto">
              Sign in with Google to enable calendar sync. Calendar access lets HQ detect conflicts and build smarter briefings.
            </p>
            <a
              href="/api/auth/signin/google"
              className="inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
            >
              <Link2 className="w-4 h-4" />
              Connect Google Calendar
            </a>
          </CardContent>
        </Card>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Calendar className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No events in the next {days} days</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Conflicts */}
          {conflicts.length > 0 && (
            <Card className="border-red-500/20 bg-red-950/10">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <CardTitle className="text-red-300">
                    {conflicts.length} Schedule Conflict{conflicts.length > 1 ? "s" : ""}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {conflicts.map((conflict, i) => (
                    <div key={i} className="text-sm text-zinc-400 border-l-2 border-red-500/40 pl-3">
                      <span className="text-zinc-200 font-medium">{conflict.event1.summary}</span>
                      <span className="text-zinc-500"> overlaps with </span>
                      <span className="text-zinc-200 font-medium">{conflict.event2.summary}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Events by date */}
          {sortedDates.map((dateStr) => (
            <div key={dateStr}>
              <h2 className="text-sm font-semibold text-zinc-400 mb-2">
                {format(new Date(dateStr + "T12:00:00"), "EEEE, MMMM d")}
              </h2>
              <div className="space-y-2">
                {grouped[dateStr].map((event) => (
                  <Card key={event.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-1 h-full min-h-8 rounded-full bg-violet-500/40 flex-shrink-0 mt-1" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium text-zinc-100">{event.summary}</span>
                            {conflicts.some(
                              (c) => c.event1.id === event.id || c.event2.id === event.id
                            ) && (
                              <Badge variant="danger" className="text-xs">conflict</Badge>
                            )}
                          </div>
                          <div className="mt-1 text-xs text-zinc-500 space-y-0.5">
                            {event.start.dateTime && (
                              <div>
                                {format(new Date(event.start.dateTime), "h:mm a")}
                                {event.end.dateTime && ` – ${format(new Date(event.end.dateTime), "h:mm a")}`}
                              </div>
                            )}
                            {event.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {event.location}
                              </div>
                            )}
                          </div>
                        </div>
                        {event.htmlLink && (
                          <a
                            href={event.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-violet-400 hover:text-violet-300 flex-shrink-0"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
