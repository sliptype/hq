"use client";

import { useState, useEffect, useCallback } from "react";
import { format, differenceInDays } from "date-fns";
import { Plus, Bell, BellOff, Trash2, RefreshCw, Edit2 } from "lucide-react";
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

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  category: string;
  dueDate: string;
  recurring: boolean;
  dismissed: boolean;
}

const emptyForm = {
  title: "",
  description: "",
  category: "general",
  dueDate: "",
  recurring: false,
  recurPattern: "",
};

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "travel", label: "Travel" },
  { value: "health", label: "Health" },
  { value: "finance", label: "Finance" },
  { value: "legal", label: "Legal" },
  { value: "personal", label: "Personal" },
];

const CATEGORY_COLORS: Record<string, string> = {
  general:  "text-zinc-400 bg-zinc-400/10",
  travel:   "text-blue-400 bg-blue-400/10",
  health:   "text-green-400 bg-green-400/10",
  finance:  "text-yellow-400 bg-yellow-400/10",
  legal:    "text-red-400 bg-red-400/10",
  personal: "text-purple-400 bg-purple-400/10",
};

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reminders");
      setReminders(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReminders(); }, [fetchReminders]);

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(r: Reminder) {
    setEditing(r);
    setForm({
      title: r.title,
      description: r.description || "",
      category: r.category,
      dueDate: format(new Date(r.dueDate), "yyyy-MM-dd"),
      recurring: r.recurring,
      recurPattern: "",
    });
    setDialogOpen(true);
  }

  async function save() {
    setSaving(true);
    try {
      if (editing) {
        await fetch(`/api/reminders/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      } else {
        await fetch("/api/reminders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      }
      setDialogOpen(false);
      fetchReminders();
    } finally {
      setSaving(false);
    }
  }

  async function dismiss(id: string) {
    await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dismissed: true }),
    });
    fetchReminders();
  }

  async function remove(id: string) {
    if (!confirm("Delete this reminder?")) return;
    await fetch(`/api/reminders/${id}`, { method: "DELETE" });
    fetchReminders();
  }

  const urgent = reminders.filter((r) => differenceInDays(new Date(r.dueDate), new Date()) <= 7);
  const upcoming = reminders.filter((r) => {
    const d = differenceInDays(new Date(r.dueDate), new Date());
    return d > 7 && d <= 30;
  });
  const later = reminders.filter((r) => differenceInDays(new Date(r.dueDate), new Date()) > 30);

  function ReminderCard({ reminder }: { reminder: Reminder }) {
    const daysUntil = differenceInDays(new Date(reminder.dueDate), new Date());
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Bell className={cn(
              "w-4 h-4 flex-shrink-0",
              daysUntil <= 3 ? "text-red-400" : daysUntil <= 7 ? "text-orange-400" : "text-yellow-400"
            )} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-zinc-100">{reminder.title}</span>
                <Badge className={cn("text-xs capitalize", CATEGORY_COLORS[reminder.category])}>
                  {reminder.category}
                </Badge>
                {reminder.recurring && (
                  <Badge variant="outline" className="text-xs">recurring</Badge>
                )}
              </div>
              {reminder.description && (
                <p className="text-xs text-zinc-500 mt-0.5">{reminder.description}</p>
              )}
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="text-zinc-500">{format(new Date(reminder.dueDate), "MMMM d, yyyy")}</span>
                {daysUntil <= 0 ? (
                  <Badge variant="danger" className="text-xs">overdue</Badge>
                ) : daysUntil <= 7 ? (
                  <Badge variant="warning" className="text-xs">{daysUntil}d</Badge>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(reminder)} title="Edit">
                <Edit2 className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => dismiss(reminder.id)} title="Dismiss">
                <BellOff className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-red-400" onClick={() => remove(reminder.id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Reminders</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{reminders.length} active reminder{reminders.length !== 1 ? "s" : ""}</p>
        </div>
        <Button size="sm" variant="primary" onClick={openNew}>
          <Plus className="w-4 h-4" />
          Add Reminder
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading reminders...
        </div>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Bell className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No active reminders</p>
            <Button size="sm" variant="outline" onClick={openNew} className="mt-4">
              <Plus className="w-4 h-4" />
              Add a reminder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {urgent.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-orange-400 uppercase tracking-wider mb-3">
                Due within 7 days ({urgent.length})
              </h2>
              <div className="space-y-2">
                {urgent.map((r) => <ReminderCard key={r.id} reminder={r} />)}
              </div>
            </div>
          )}
          {upcoming.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                This month ({upcoming.length})
              </h2>
              <div className="space-y-2">
                {upcoming.map((r) => <ReminderCard key={r.id} reminder={r} />)}
              </div>
            </div>
          )}
          {later.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-zinc-600 uppercase tracking-wider mb-3">
                Later ({later.length})
              </h2>
              <div className="space-y-2">
                {later.map((r) => <ReminderCard key={r.id} reminder={r} />)}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Reminder" : "Add Reminder"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Title *</label>
              <Input
                placeholder="e.g. Passport renewal"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Category</label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Due Date *</label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Description</label>
              <Textarea
                placeholder="Additional context..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving || !form.title || !form.dueDate}>
              {saving && <RefreshCw className="w-4 h-4 animate-spin" />}
              {editing ? "Save" : "Add Reminder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
