"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { Plus, CheckSquare, Square, Trash2, RefreshCw, Edit2 } from "lucide-react";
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
import { cn, priorityColor } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  dueDate: string | null;
  notes: string | null;
}

const emptyForm = {
  title: "",
  description: "",
  category: "general",
  priority: "medium",
  status: "open",
  dueDate: "",
  notes: "",
};

const CATEGORIES = ["general", "music", "touring", "business", "personal"];
const PRIORITIES = ["urgent", "high", "medium", "low"];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("open");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks");
      const all: Task[] = await res.json();
      const filtered =
        filter === "all"
          ? all
          : filter === "done"
          ? all.filter((t) => t.status === "done")
          : all.filter((t) => t.status === "open" || t.status === "in_progress");
      setTasks(filtered);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  function openNew() {
    setEditingTask(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || "",
      category: task.category,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ? format(new Date(task.dueDate), "yyyy-MM-dd") : "",
      notes: task.notes || "",
    });
    setDialogOpen(true);
  }

  async function saveTask() {
    setSaving(true);
    try {
      const payload = { ...form, dueDate: form.dueDate || null };
      if (editingTask) {
        await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setDialogOpen(false);
      fetchTasks();
    } finally {
      setSaving(false);
    }
  }

  async function toggleDone(task: Task) {
    const newStatus = task.status === "done" ? "open" : "done";
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchTasks();
  }

  async function deleteTask(id: string) {
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    fetchTasks();
  }

  const grouped = PRIORITIES.reduce((acc, p) => {
    acc[p] = tasks.filter((t) => t.priority === p);
    return acc;
  }, {} as Record<string, Task[]>);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Tasks</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{tasks.length} {filter} task{tasks.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-700 overflow-hidden">
            {["open", "done", "all"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-3 py-1.5 text-xs capitalize transition-colors",
                  filter === f ? "bg-zinc-700 text-zinc-100" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Button size="sm" variant="primary" onClick={openNew}>
            <Plus className="w-4 h-4" />
            Add Task
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-8">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading tasks...
        </div>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <CheckSquare className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No {filter} tasks</p>
            <Button size="sm" variant="outline" onClick={openNew} className="mt-4">
              <Plus className="w-4 h-4" />
              Add a task
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {PRIORITIES.map((priority) => {
            const priorityTasks = grouped[priority];
            if (priorityTasks.length === 0) return null;
            return (
              <div key={priority}>
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={cn("text-xs capitalize", priorityColor(priority))}>
                    {priority}
                  </Badge>
                  <span className="text-xs text-zinc-600">{priorityTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {priorityTasks.map((task) => (
                    <Card
                      key={task.id}
                      className={cn(
                        "transition-opacity",
                        task.status === "done" && "opacity-50"
                      )}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-center gap-3">
                          <button onClick={() => toggleDone(task)} className="flex-shrink-0">
                            {task.status === "done" ? (
                              <CheckSquare className="w-4 h-4 text-green-400" />
                            ) : (
                              <Square className="w-4 h-4 text-zinc-500 hover:text-zinc-300" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className={cn(
                              "text-sm font-medium",
                              task.status === "done" ? "line-through text-zinc-500" : "text-zinc-100"
                            )}>
                              {task.title}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <Badge variant="outline" className="text-xs capitalize">
                                {task.category}
                              </Badge>
                              {task.dueDate && (
                                <span className="text-xs text-zinc-500">
                                  due {format(new Date(task.dueDate), "MMM d")}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(task)}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:text-red-400"
                              onClick={() => deleteTask(task.id)}
                            >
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
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit Task" : "Add Task"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Title *</label>
              <Input
                placeholder="Task title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Priority</label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Category</label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Due Date</label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Notes</label>
              <Textarea
                placeholder="Additional details..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={saveTask} disabled={saving || !form.title}>
              {saving && <RefreshCw className="w-4 h-4 animate-spin" />}
              {editingTask ? "Save" : "Add Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
