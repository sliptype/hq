"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { Plus, Plane, Hotel, Car, Train, Bus, Trash2, RefreshCw, Edit2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";

interface TravelItem {
  id: string;
  title: string;
  type: string;
  confirmationNo: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  departurePlace: string | null;
  arrivalPlace: string | null;
  airline: string | null;
  flightNumber: string | null;
  hotelName: string | null;
  hotelAddress: string | null;
  checkIn: string | null;
  checkOut: string | null;
  status: string;
  cost: number | null;
  notes: string | null;
  show?: { title: string; city: string | null; date: string } | null;
}

const emptyForm = {
  type: "flight",
  title: "",
  confirmationNo: "",
  departureTime: "",
  arrivalTime: "",
  departurePlace: "",
  arrivalPlace: "",
  airline: "",
  flightNumber: "",
  hotelName: "",
  hotelAddress: "",
  checkIn: "",
  checkOut: "",
  status: "pending",
  cost: "",
  notes: "",
};

function TravelTypeIcon({ type, size = 4 }: { type: string; size?: number }) {
  const cls = `w-${size} h-${size}`;
  switch (type) {
    case "flight": return <Plane className={cls} />;
    case "hotel": return <Hotel className={cls} />;
    case "car_rental": return <Car className={cls} />;
    case "train": return <Train className={cls} />;
    case "ground_transport": return <Bus className={cls} />;
    default: return <Plane className={cls} />;
  }
}

export default function TravelPage() {
  const [items, setItems] = useState<TravelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TravelItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/travel");
      setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(item: TravelItem) {
    setEditing(item);
    setForm({
      type: item.type,
      title: item.title,
      confirmationNo: item.confirmationNo || "",
      departureTime: item.departureTime ? format(new Date(item.departureTime), "yyyy-MM-dd'T'HH:mm") : "",
      arrivalTime: item.arrivalTime ? format(new Date(item.arrivalTime), "yyyy-MM-dd'T'HH:mm") : "",
      departurePlace: item.departurePlace || "",
      arrivalPlace: item.arrivalPlace || "",
      airline: item.airline || "",
      flightNumber: item.flightNumber || "",
      hotelName: item.hotelName || "",
      hotelAddress: item.hotelAddress || "",
      checkIn: item.checkIn ? format(new Date(item.checkIn), "yyyy-MM-dd") : "",
      checkOut: item.checkOut ? format(new Date(item.checkOut), "yyyy-MM-dd") : "",
      status: item.status,
      cost: item.cost?.toString() || "",
      notes: item.notes || "",
    });
    setDialogOpen(true);
  }

  async function save() {
    setSaving(true);
    try {
      const payload = { ...form, cost: form.cost ? parseFloat(form.cost) : null };
      if (editing) {
        await fetch(`/api/travel/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/travel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setDialogOpen(false);
      fetchItems();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this travel item?")) return;
    await fetch(`/api/travel/${id}`, { method: "DELETE" });
    fetchItems();
  }

  const flights = items.filter((i) => i.type === "flight");
  const hotels = items.filter((i) => i.type === "hotel");
  const other = items.filter((i) => i.type !== "flight" && i.type !== "hotel");

  function Section({ title, items: sectionItems }: { title: string; items: TravelItem[] }) {
    if (sectionItems.length === 0) return null;
    return (
      <div>
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">{title}</h2>
        <div className="space-y-2">
          {sectionItems.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0 text-zinc-300">
                    <TravelTypeIcon type={item.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-zinc-100 text-sm">{item.title}</span>
                      <Badge
                        variant={item.status === "confirmed" ? "success" : "warning"}
                        className="text-xs"
                      >
                        {item.status}
                      </Badge>
                      {item.confirmationNo && (
                        <span className="text-xs text-zinc-500 font-mono"># {item.confirmationNo}</span>
                      )}
                    </div>

                    <div className="mt-1.5 text-xs text-zinc-500 space-y-0.5">
                      {item.type === "flight" && (
                        <>
                          {item.departureTime && (
                            <div>
                              Departs {format(new Date(item.departureTime), "EEE MMM d, h:mm a")}
                              {item.departurePlace && ` from ${item.departurePlace}`}
                            </div>
                          )}
                          {item.arrivalTime && item.arrivalPlace && (
                            <div>
                              Arrives {format(new Date(item.arrivalTime), "h:mm a")} at {item.arrivalPlace}
                            </div>
                          )}
                          {item.airline && item.flightNumber && (
                            <div>{item.airline} {item.flightNumber}</div>
                          )}
                        </>
                      )}
                      {item.type === "hotel" && (
                        <>
                          {item.hotelName && <div>{item.hotelName}</div>}
                          {item.hotelAddress && <div>{item.hotelAddress}</div>}
                          {item.checkIn && item.checkOut && (
                            <div>
                              Check-in {format(new Date(item.checkIn), "MMM d")} →
                              Check-out {format(new Date(item.checkOut), "MMM d")}
                            </div>
                          )}
                        </>
                      )}
                      {item.cost && <div>${item.cost.toLocaleString()}</div>}
                      {item.show && (
                        <div className="text-violet-400">
                          For: {item.show.title} ({format(new Date(item.show.date), "MMM d")})
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-red-400" onClick={() => remove(item.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Travel</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {flights.length} flight{flights.length !== 1 ? "s" : ""} · {hotels.length} hotel{hotels.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button size="sm" variant="primary" onClick={openNew}>
          <Plus className="w-4 h-4" />
          Add Travel
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading travel...
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Plane className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No travel booked yet</p>
            <Button size="sm" variant="outline" onClick={openNew} className="mt-4">
              <Plus className="w-4 h-4" />
              Add first travel item
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <Section title="Flights" items={flights} />
          <Section title="Hotels" items={hotels} />
          <Section title="Other" items={other} />
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Travel" : "Add Travel"}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Type</label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="flight">Flight</SelectItem>
                  <SelectItem value="hotel">Hotel</SelectItem>
                  <SelectItem value="car_rental">Car Rental</SelectItem>
                  <SelectItem value="train">Train</SelectItem>
                  <SelectItem value="ground_transport">Ground Transport</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Status</label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2">
              <label className="text-xs text-zinc-400 mb-1 block">Title *</label>
              <Input
                placeholder="e.g. SLC → ORD — United 1234"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Confirmation #</label>
              <Input
                placeholder="ABC123"
                value={form.confirmationNo}
                onChange={(e) => setForm({ ...form, confirmationNo: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Cost ($)</label>
              <Input
                type="number"
                placeholder="0"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </div>

            {form.type === "flight" && (
              <>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Airline</label>
                  <Input
                    placeholder="United"
                    value={form.airline}
                    onChange={(e) => setForm({ ...form, airline: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Flight #</label>
                  <Input
                    placeholder="UA 1234"
                    value={form.flightNumber}
                    onChange={(e) => setForm({ ...form, flightNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Departure Time</label>
                  <Input
                    type="datetime-local"
                    value={form.departureTime}
                    onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Arrival Time</label>
                  <Input
                    type="datetime-local"
                    value={form.arrivalTime}
                    onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">From</label>
                  <Input
                    placeholder="ORD - Chicago O'Hare"
                    value={form.departurePlace}
                    onChange={(e) => setForm({ ...form, departurePlace: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">To</label>
                  <Input
                    placeholder="SLC - Salt Lake City"
                    value={form.arrivalPlace}
                    onChange={(e) => setForm({ ...form, arrivalPlace: e.target.value })}
                  />
                </div>
              </>
            )}

            {form.type === "hotel" && (
              <>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Hotel Name</label>
                  <Input
                    placeholder="Hotel name"
                    value={form.hotelName}
                    onChange={(e) => setForm({ ...form, hotelName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Address</label>
                  <Input
                    placeholder="123 Main St, City"
                    value={form.hotelAddress}
                    onChange={(e) => setForm({ ...form, hotelAddress: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Check-in</label>
                  <Input
                    type="date"
                    value={form.checkIn}
                    onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Check-out</label>
                  <Input
                    type="date"
                    value={form.checkOut}
                    onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="col-span-2">
              <label className="text-xs text-zinc-400 mb-1 block">Notes</label>
              <Textarea
                placeholder="Seat number, special instructions, etc."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving || !form.title}>
              {saving && <RefreshCw className="w-4 h-4 animate-spin" />}
              {editing ? "Save" : "Add Travel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
