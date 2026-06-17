"use client";

import { useState, useEffect, useCallback } from "react";
import { format, differenceInDays } from "date-fns";
import {
  Plus, MapPin, Calendar, DollarSign, Hotel, Plane,
  ChevronDown, Trash2, FileText, RefreshCw, Edit2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { cn, statusColor, lodgingColor } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface Show {
  id: string;
  title: string;
  venue: string | null;
  city: string | null;
  state: string | null;
  country: string;
  date: string;
  setTime: string | null;
  doorsTime: string | null;
  soundcheckTime: string | null;
  status: string;
  type: string;
  festival: string | null;
  guarantee: number | null;
  paidStatus: string;
  lodgingStatus: string;
  lodgingName: string | null;
  travelRequired: boolean;
  notes: string | null;
  travelItems: Array<{ id: string; type: string; title: string }>;
}

const emptyForm = {
  title: "",
  venue: "",
  city: "",
  state: "",
  country: "US",
  date: "",
  setTime: "",
  doorsTime: "",
  type: "headline",
  status: "confirmed",
  festival: "",
  guarantee: "",
  paidStatus: "unpaid",
  lodgingStatus: "unknown",
  lodgingName: "",
  travelRequired: true,
  notes: "",
};

export default function ShowsPage() {
  const [shows, setShows] = useState<Show[]>([]);
  const [filter, setFilter] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingShow, setEditingShow] = useState<Show | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [itinerary, setItinerary] = useState<{ showId: string; content: string } | null>(null);
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [expandedShow, setExpandedShow] = useState<string | null>(null);

  const fetchShows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/shows?filter=${filter}`);
      const data = await res.json();
      setShows(data);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchShows(); }, [fetchShows]);

  function openNew() {
    setEditingShow(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(show: Show) {
    setEditingShow(show);
    setForm({
      title: show.title,
      venue: show.venue || "",
      city: show.city || "",
      state: show.state || "",
      country: show.country,
      date: format(new Date(show.date), "yyyy-MM-dd"),
      setTime: show.setTime || "",
      doorsTime: show.doorsTime || "",
      type: show.type,
      status: show.status,
      festival: show.festival || "",
      guarantee: show.guarantee?.toString() || "",
      paidStatus: show.paidStatus,
      lodgingStatus: show.lodgingStatus,
      lodgingName: show.lodgingName || "",
      travelRequired: show.travelRequired,
      notes: show.notes || "",
    });
    setDialogOpen(true);
  }

  async function saveShow() {
    setSaving(true);
    try {
      const payload = {
        ...form,
        guarantee: form.guarantee ? parseFloat(form.guarantee as string) : null,
      };
      if (editingShow) {
        await fetch(`/api/shows/${editingShow.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/shows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setDialogOpen(false);
      fetchShows();
    } finally {
      setSaving(false);
    }
  }

  async function deleteShow(id: string) {
    if (!confirm("Delete this show?")) return;
    await fetch(`/api/shows/${id}`, { method: "DELETE" });
    fetchShows();
  }

  async function buildItinerary(showId: string) {
    setItineraryLoading(true);
    setItinerary(null);
    setExpandedShow(showId);
    try {
      const res = await fetch(`/api/shows/${showId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "itinerary" }),
      });
      const data = await res.json();
      setItinerary({ showId, content: data.itinerary });
    } finally {
      setItineraryLoading(false);
    }
  }

  const urgentShows = shows.filter((s) => {
    const days = differenceInDays(new Date(s.date), new Date());
    return days <= 7 && days >= 0;
  });

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Shows</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {shows.length} {filter} show{shows.length !== 1 ? "s" : ""}
            {urgentShows.length > 0 && (
              <span className="text-orange-400 ml-2">· {urgentShows.length} within 7 days</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden">
            {["upcoming", "past", "all"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-3 py-1.5 text-xs capitalize transition-colors",
                  filter === f
                    ? "bg-zinc-700 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Button size="sm" variant="primary" onClick={openNew}>
            <Plus className="w-4 h-4" />
            Add Show
          </Button>
        </div>
      </div>

      {/* Shows list */}
      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading shows...
        </div>
      ) : shows.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <MapPin className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No {filter} shows found</p>
            <Button size="sm" variant="outline" onClick={openNew} className="mt-4">
              <Plus className="w-4 h-4" />
              Add your first show
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {shows.map((show) => {
            const daysUntil = differenceInDays(new Date(show.date), new Date());
            const isExpanded = expandedShow === show.id;

            return (
              <Card
                key={show.id}
                className={cn(
                  "transition-colors",
                  daysUntil <= 3 && daysUntil >= 0 && "border-orange-500/30"
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Date block */}
                    <div className="text-center w-12 flex-shrink-0 pt-0.5">
                      <div className="text-xs text-zinc-500 uppercase">{format(new Date(show.date), "MMM")}</div>
                      <div className="text-2xl font-black text-zinc-100 leading-none">{format(new Date(show.date), "d")}</div>
                      <div className="text-xs text-zinc-600">{format(new Date(show.date), "EEE")}</div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-zinc-100">{show.title}</span>
                        <Badge className={cn("text-xs", statusColor(show.status))}>
                          {show.status}
                        </Badge>
                        <Badge variant="outline" className="text-xs capitalize">
                          {show.type}
                        </Badge>
                        {daysUntil >= 0 && daysUntil <= 7 && (
                          <Badge variant="warning" className="text-xs">
                            {daysUntil === 0 ? "today!" : `${daysUntil}d away`}
                          </Badge>
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center gap-4 text-xs text-zinc-500 flex-wrap">
                        {(show.venue || show.city) && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {[show.venue, show.city, show.state].filter(Boolean).join(", ")}
                          </span>
                        )}
                        {show.setTime && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Set: {show.setTime}
                          </span>
                        )}
                        {show.guarantee && (
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            ${show.guarantee.toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-2 flex-wrap">
                        <div className={cn("text-xs px-2 py-0.5 rounded-full flex items-center gap-1", lodgingColor(show.lodgingStatus))}>
                          <Hotel className="w-3 h-3" />
                          {show.lodgingStatus === "booked"
                            ? show.lodgingName || "Hotel booked"
                            : show.lodgingStatus === "not_needed"
                            ? "No hotel needed"
                            : show.lodgingStatus === "needed"
                            ? "Hotel needed!"
                            : "Hotel unknown"}
                        </div>
                        {show.travelRequired && (
                          <div className="text-xs px-2 py-0.5 rounded-full bg-blue-400/10 text-blue-400 flex items-center gap-1">
                            <Plane className="w-3 h-3" />
                            Travel required
                          </div>
                        )}
                        <div className={cn(
                          "text-xs px-2 py-0.5 rounded-full",
                          show.paidStatus === "paid"
                            ? "bg-green-400/10 text-green-400"
                            : show.paidStatus === "partial"
                            ? "bg-yellow-400/10 text-yellow-400"
                            : "bg-zinc-800 text-zinc-500"
                        )}>
                          {show.paidStatus}
                        </div>
                      </div>

                      {/* Itinerary content */}
                      {isExpanded && (itineraryLoading || itinerary?.showId === show.id) && (
                        <div className="mt-4 p-4 rounded-lg bg-zinc-800/50 border border-zinc-700">
                          {itineraryLoading ? (
                            <div className="flex items-center gap-2 text-sm text-zinc-500">
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Building itinerary with HQ...
                            </div>
                          ) : itinerary?.showId === show.id ? (
                            <div className="prose-hq text-sm">
                              <ReactMarkdown>{itinerary.content}</ReactMarkdown>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Build itinerary"
                        onClick={() => {
                          if (isExpanded && itinerary?.showId === show.id) {
                            setExpandedShow(null);
                            setItinerary(null);
                          } else {
                            buildItinerary(show.id);
                          }
                        }}
                      >
                        <FileText className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(show)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:text-red-400"
                        onClick={() => deleteShow(show.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingShow ? "Edit Show" : "Add Show"}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs text-zinc-400 mb-1 block">Show Title *</label>
              <Input
                placeholder="e.g. Lost Lands 2026"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Date *</label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Type</label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="headline">Headline</SelectItem>
                  <SelectItem value="support">Support</SelectItem>
                  <SelectItem value="festival">Festival</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Venue</label>
              <Input
                placeholder="Venue name"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">City</label>
              <Input
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">State</label>
              <Input
                placeholder="OH"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Status</label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Set Time</label>
              <Input
                placeholder="10:30 PM"
                value={form.setTime}
                onChange={(e) => setForm({ ...form, setTime: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Doors</label>
              <Input
                placeholder="8:00 PM"
                value={form.doorsTime}
                onChange={(e) => setForm({ ...form, doorsTime: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Guarantee ($)</label>
              <Input
                type="number"
                placeholder="0"
                value={form.guarantee}
                onChange={(e) => setForm({ ...form, guarantee: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Payment Status</label>
              <Select value={form.paidStatus} onValueChange={(v) => setForm({ ...form, paidStatus: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Lodging Status</label>
              <Select value={form.lodgingStatus} onValueChange={(v) => setForm({ ...form, lodgingStatus: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unknown">Unknown</SelectItem>
                  <SelectItem value="needed">Needed</SelectItem>
                  <SelectItem value="booked">Booked</SelectItem>
                  <SelectItem value="not_needed">Not Needed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Hotel Name</label>
              <Input
                placeholder="Hotel name (if booked)"
                value={form.lodgingName}
                onChange={(e) => setForm({ ...form, lodgingName: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <label className="text-xs text-zinc-400 mb-1 block">Notes</label>
              <Textarea
                placeholder="Any additional notes..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveShow} disabled={saving || !form.title || !form.date}>
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
              {editingShow ? "Save Changes" : "Add Show"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
