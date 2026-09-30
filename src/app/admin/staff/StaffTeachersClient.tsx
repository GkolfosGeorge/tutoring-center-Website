"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, X, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAllSubjectsForClassYear, getAllOfferedSubjects } from "@/lib/subjects";
import GroupPickerPopup from "./GroupPickerPopup";

type Group = { id: string; name: string; classYear: string | null };
type Assignment = { groupId: string; groupName: string; classYear: string | null; subject: string };
// Στη φόρμα: ένα τμήμα μπορεί να έχει πολλά μαθήματα με τον ίδιο καθηγητή
// (π.χ. Άλγεβρα + Μαθηματικά Προσανατολισμού) — ισοπεδώνεται σε Assignment[] στην αποθήκευση.
type GroupSelection = { groupId: string; groupName: string; classYear: string | null; subjects: string[] };
type Teacher = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  assignments: Assignment[];
  hoursThisMonth: number;
};

const FALLBACK_SUBJECTS = getAllOfferedSubjects();
const EMPTY_FORM = { fullName: "", email: "", phone: "", notes: "", groups: [] as GroupSelection[] };

function toGroupSelections(assignments: Assignment[]): GroupSelection[] {
  const byGroup = new Map<string, GroupSelection>();
  for (const a of assignments) {
    const g = byGroup.get(a.groupId) ?? { groupId: a.groupId, groupName: a.groupName, classYear: a.classYear, subjects: [] };
    g.subjects.push(a.subject);
    byGroup.set(a.groupId, g);
  }
  return [...byGroup.values()];
}

export default function StaffTeachersClient() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [allGroups, setAllGroups] = useState<Group[]>([]);
  const [groupSubjects, setGroupSubjects] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/staff-teachers")
      .then((r) => r.json())
      .then(setTeachers)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    fetch("/api/groups")
      .then((r) => r.json())
      .then((gs) => setAllGroups(Array.isArray(gs) ? gs : []));
    fetch("/api/groups/subjects")
      .then((r) => r.json())
      .then((m) => setGroupSubjects(m && typeof m === "object" && !Array.isArray(m) ? m : {}));
  }, [load]);

  function openCreate() {
    setEditId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(t: Teacher) {
    setEditId(t.id);
    setForm({
      fullName: t.fullName,
      email: t.email ?? "",
      phone: t.phone ?? "",
      notes: t.notes ?? "",
      groups: toGroupSelections(t.assignments),
    });
    setShowForm(true);
  }

  function onGroupSelectionChange(groupIds: string[]) {
    setForm((f) => {
      const next = groupIds.map((gid) => {
        const existing = f.groups.find((g) => g.groupId === gid);
        if (existing) return existing;
        const g = allGroups.find((g) => g.id === gid)!;
        // Αν το τμήμα έχει ένα μόνο μάθημα, προεπιλέγεται.
        const available = groupSubjects[g.id] ?? [];
        return { groupId: g.id, groupName: g.name, classYear: g.classYear, subjects: available.length === 1 ? [...available] : [] };
      });
      return { ...f, groups: next };
    });
  }

  function toggleGroupSubject(groupId: string, subject: string) {
    setForm((f) => ({
      ...f,
      groups: f.groups.map((g) =>
        g.groupId !== groupId
          ? g
          : { ...g, subjects: g.subjects.includes(subject) ? g.subjects.filter((s) => s !== subject) : [...g.subjects, subject] }
      ),
    }));
  }

  // Μαθήματα του ίδιου του τμήματος (μαθητές + ημερολόγιο). Αν το τμήμα δεν έχει ακόμα
  // τίποτα από τα δύο, πέφτουμε στα μαθήματα της τάξης. Τα ήδη επιλεγμένα κρατιούνται
  // πάντα ορατά, ώστε μια παλιά ανάθεση να μπορεί να ξετσεκαριστεί.
  function subjectOptions(g: GroupSelection): string[] {
    const own = groupSubjects[g.groupId] ?? [];
    const base = own.length > 0 ? own : g.classYear ? getAllSubjectsForClassYear(g.classYear) : FALLBACK_SUBJECTS;
    return Array.from(new Set([...base, ...g.subjects]));
  }

  async function save() {
    if (!form.fullName.trim()) return;
    setSaving(true);
    try {
      const url = editId ? `/api/staff-teachers/${editId}` : "/api/staff-teachers";
      await fetch(url, {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          notes: form.notes,
          assignments: form.groups.flatMap((g) => g.subjects.map((subject) => ({ groupId: g.groupId, subject }))),
        }),
      });
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setConfirmDeleteId(null);
    await fetch(`/api/staff-teachers/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-semibold text-gray-900">Διδάσκοντες</h1>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus size={14} className="mr-1" /> Νέος καθηγητής
        </Button>
      </div>
      <p className="text-sm text-gray-500 mb-5">Στοιχεία επικοινωνίας και ανάθεση σε τμήματα ανά μάθημα.</p>

      {loading ? (
        <p className="text-sm text-gray-400">Φόρτωση...</p>
      ) : teachers.length === 0 ? (
        <p className="text-sm text-gray-400">Δεν έχουν καταχωρηθεί καθηγητές.</p>
      ) : (
        <div className="space-y-2">
          {teachers.map((t) => {
            const subjects = Array.from(new Set(t.assignments.map((a) => a.subject)));
            return (
              <Card key={t.id}>
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <Link href={`/admin/staff/${t.id}`} className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{t.fullName}</p>
                    <p className="text-xs text-gray-500 mb-1.5">
                      {subjects.length > 0 ? subjects.join(", ") : "Χωρίς μάθημα ακόμα"} · {t.hoursThisMonth} ώρες τον μήνα
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {t.assignments.map((a) => (
                        <span key={`${a.groupId}-${a.subject}`} className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                          {a.groupName} · {a.subject}
                        </span>
                      ))}
                      {t.assignments.length === 0 && <span className="text-[11px] text-gray-400">Χωρίς τμήματα</span>}
                    </div>
                  </Link>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(t)}>
                      Επεξεργασία
                    </Button>
                    {confirmDeleteId === t.id ? (
                      <div className="flex items-center gap-1">
                        <Button type="button" variant="destructive" size="sm" onClick={() => remove(t.id)}>
                          Σίγουρα
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Άκυρο
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(t.id)}
                        className="text-gray-400 hover:text-red-600 p-2"
                        title="Διαγραφή"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-end">
          <div className="bg-white h-full w-full max-w-md shadow-xl overflow-y-auto">
            <Card className="border-0 shadow-none rounded-none h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{editId ? "Επεξεργασία καθηγητή" : "Νέος καθηγητής"}</CardTitle>
                  <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={18} />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ονοματεπώνυμο *</label>
                  <Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Τηλέφωνο</label>
                  <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Σημειώσεις</label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    rows={3}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700">Τμήματα & μάθημα ανά τμήμα</label>
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowGroupPicker(true)}>
                      Επιλογή τμημάτων
                    </Button>
                  </div>
                  {form.groups.length === 0 ? (
                    <p className="text-xs text-gray-400">Κανένα τμήμα ακόμα.</p>
                  ) : (
                    <div className="space-y-3">
                      {form.groups.map((g) => {
                        const own = groupSubjects[g.groupId] ?? [];
                        return (
                          <div key={g.groupId}>
                            <p className="text-xs font-medium text-gray-700 mb-1">{g.groupName}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {subjectOptions(g).map((s) => {
                                const checked = g.subjects.includes(s);
                                const stale = checked && own.length > 0 && !own.includes(s);
                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => toggleGroupSubject(g.groupId, s)}
                                    title={stale ? "Το τμήμα δεν έχει αυτό το μάθημα — δεν μετράει ώρες" : undefined}
                                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                                      stale
                                        ? "bg-amber-50 text-amber-800 border-amber-300 line-through"
                                        : checked
                                        ? "bg-blue-600 text-white border-blue-600"
                                        : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
                                    }`}
                                  >
                                    {s}
                                  </button>
                                );
                              })}
                            </div>
                            {g.subjects.length === 0 && <p className="text-[11px] text-gray-400 mt-1">Επίλεξε μάθημα — χωρίς μάθημα η ανάθεση δεν αποθηκεύεται.</p>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="pt-2">
                  <Button type="button" disabled={saving} onClick={save} className="w-full">
                    {saving ? "Αποθήκευση..." : "Αποθήκευση"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {showGroupPicker && (
        <GroupPickerPopup
          groups={allGroups}
          selected={form.groups.map((g) => g.groupId)}
          onChange={onGroupSelectionChange}
          onClose={() => setShowGroupPicker(false)}
        />
      )}
    </div>
  );
}
