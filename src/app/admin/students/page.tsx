"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Users, Key, ChevronRight, ChevronDown, X, Search } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CLASS_YEARS, DIRECTIONS_BY_CLASS, LYCEUM_WITH_DIRECTIONS,
  getSubjectsForStudent,
} from "@/lib/subjects";

type Student = {
  id: string;
  classYear: string;
  direction: string | null;
  schoolYear: string | null;
  endedAt?: string | null;
  user: { id: string; name: string; username: string };
  groups: { id: string; groupId: string; group: { id: string; name: string } }[];
};

type Group = { id: string; name: string };

// ── Hierarchy: class year → τμήμα → students ──

const NO_GROUP_KEY = "__no_group__";

type GroupNode = { key: string; label: string; students: Student[] };
type YearNode = { year: string; groups: GroupNode[]; total: number };

function buildYearNode(year: string, students: Student[]): YearNode {
  const yearStudents = students.filter(s => s.classYear === year);
  const groupMap = new Map<string, GroupNode>();
  for (const s of yearStudents) {
    if (s.groups.length === 0) {
      if (!groupMap.has(NO_GROUP_KEY)) groupMap.set(NO_GROUP_KEY, { key: NO_GROUP_KEY, label: "Χωρίς τμήμα", students: [] });
      groupMap.get(NO_GROUP_KEY)!.students.push(s);
    } else {
      for (const sg of s.groups) {
        if (!groupMap.has(sg.groupId)) groupMap.set(sg.groupId, { key: sg.groupId, label: sg.group.name, students: [] });
        groupMap.get(sg.groupId)!.students.push(s);
      }
    }
  }
  const groups = [...groupMap.values()].sort((a, b) => {
    if (a.key === NO_GROUP_KEY) return 1;
    if (b.key === NO_GROUP_KEY) return -1;
    return a.label.localeCompare(b.label, "el");
  });
  for (const g of groups) g.students.sort((a, b) => a.user.name.localeCompare(b.user.name, "el"));
  return { year, groups, total: yearStudents.length };
}

type SubjectRow = {
  subject: string;
  specialtyName: string;
  annualCost: string;
  checked: boolean;
};

const EMPTY_FORM = {
  name: "", username: "", password: "",
  classYear: "Α' Λυκείου", direction: "",
  groupIds: [] as string[],
  firstName: "", lastName: "", phone: "", email: "",
  fatherName: "", fatherPhone: "", motherName: "", motherPhone: "",
  primaryContact: "FATHER" as "FATHER" | "MOTHER",
  parentEmail: "", address: "", comments: "", afm: "", afmOwner: null as "FATHER" | "MOTHER" | null, doy: "",
};

function MultiGroupSelect({
  groups, selectedIds, onChange,
}: {
  groups: Group[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const available = groups.filter(
    g => !selectedIds.includes(g.id) &&
    g.name.toLowerCase().includes(query.toLowerCase())
  );
  const selected = groups.filter(g => selectedIds.includes(g.id));

  function add(id: string) {
    onChange([...selectedIds, id]);
    setQuery("");
    setOpen(false);
  }
  function remove(id: string) {
    onChange(selectedIds.filter(x => x !== id));
  }

  return (
    <div ref={ref} className="sm:col-span-2 lg:col-span-1">
      <label className="block text-sm font-medium text-gray-700 mb-1">Τμήμα</label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selected.map(g => (
            <span key={g.id} className="flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
              {g.name}
              <button type="button" onClick={() => remove(g.id)} className="hover:text-red-600">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          placeholder={selected.length ? "+ Προσθήκη τμήματος..." : "Αναζήτηση τμήματος..."}
          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {open && (
          <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden max-h-52 overflow-y-auto">
            {available.length === 0 && !query && (
              <p className="text-xs text-gray-400 px-3 py-2">Δεν υπάρχουν διαθέσιμα τμήματα.</p>
            )}
            {available.map(g => (
              <button key={g.id} type="button" onMouseDown={() => add(g.id)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-700 text-gray-700">
                {g.name}
              </button>
            ))}
            {available.length === 0 && query && (
              <p className="text-xs text-gray-400 px-3 py-2">Δεν βρέθηκαν αποτελέσματα.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showExtra, setShowExtra] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [subjectRows, setSubjectRows] = useState<SubjectRow[]>([]);
  const [listSearch, setListSearch] = useState("");
  const [showReturning, setShowReturning] = useState(false);
  const [returning, setReturning] = useState<{ id: string; user: { name: string }; years: { classYear: string; schoolYear: { name: string } }[] }[] | null>(null);
  const [returningSearch, setReturningSearch] = useState("");
  const [openYear, setOpenYear] = useState<string | null>(null);

  async function loadStudents() {
    const res = await fetch("/api/students");
    if (res.ok) setStudents(await res.json());
  }

  async function loadGroups() {
    const res = await fetch("/api/groups");
    if (res.ok) setGroups(await res.json());
  }

  useEffect(() => { loadStudents(); loadGroups(); }, []);

  useEffect(() => {
    const subjects = getSubjectsForStudent(form.classYear, form.direction || null);
    setSubjectRows(subjects.map(s => ({ subject: s, specialtyName: "", annualCost: "", checked: false })));
  }, [form.classYear, form.direction]);

  const selectedRows = subjectRows.filter(r => r.checked);
  const totalAnnual = selectedRows.reduce((sum, r) => sum + parseFloat(r.annualCost || "0"), 0);

  function toggleSubject(idx: number) {
    setSubjectRows(rows => rows.map((r, i) => i === idx ? { ...r, checked: !r.checked } : r));
  }
  function setField(idx: number, field: keyof SubjectRow, value: string) {
    setSubjectRows(rows => rows.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  }

  const needsDirection = LYCEUM_WITH_DIRECTIONS.includes(form.classYear);
  const directions = DIRECTIONS_BY_CLASS[form.classYear] ?? [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (needsDirection && !form.direction) { alert("Επιλέξτε κατεύθυνση"); return; }
    setLoading(true);

    const displayName = form.firstName && form.lastName
      ? `${form.firstName} ${form.lastName}`
      : form.name;

    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: displayName || form.username,
        username: form.username,
        password: form.password,
        classYear: form.classYear,
        direction: form.direction || null,
        groupIds: form.groupIds,
        firstName: form.firstName || null,
        lastName: form.lastName || null,
        phone: form.phone || null,
        email: form.email || null,
        fatherName: form.fatherName || null,
        fatherPhone: form.fatherPhone || null,
        motherName: form.motherName || null,
        motherPhone: form.motherPhone || null,
        primaryContact: form.primaryContact || null,
        parentEmail: form.parentEmail || null,
        address: form.address || null,
        comments: form.comments || null,
        afm: form.afm || null,
        afmOwner: form.afmOwner || null,
        doy: form.doy || null,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      alert(err.error || "Σφάλμα");
      setLoading(false);
      return;
    }

    const student = await res.json();
    const profileId = student.studentProfile?.id;

    if (profileId) {
      for (const row of selectedRows) {
        const subjectName = row.subject === "Ειδικότητα"
          ? (row.specialtyName.trim() || "Ειδικότητα")
          : row.subject;
        await fetch("/api/enrollments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: profileId, subject: subjectName, costPerHour: parseFloat(row.annualCost || "0") }),
        });
      }
    }

    setLoading(false);
    setShowForm(false);
    setShowExtra(false);
    setForm(EMPTY_FORM);
    loadStudents();
  }

  async function handleDelete(id: string, name: string) {
    const typed = prompt(
      `ΟΡΙΣΤΙΚΗ διαγραφή του μαθητή "${name}" από ΟΛΟ το σύστημα (όλα τα έτη, βαθμοί, απουσίες, στοιχεία).\n\n` +
      `Αν ο μαθητής απλώς σταμάτησε, χρησιμοποίησε «Διακοπή φοίτησης» στην καρτέλα του — εκεί διατηρούνται τα δεδομένα.\n\n` +
      `Για επιβεβαίωση πληκτρολόγησε το ονοματεπώνυμο:`,
    );
    if (typed === null || typed.trim() !== name.trim()) {
      if (typed !== null) alert("Το όνομα δεν ταιριάζει — δεν έγινε διαγραφή.");
      return;
    }
    let res = await fetch(`/api/students/${id}`, { method: "DELETE" });
    if (res.status === 409) {
      const body = await res.json().catch(() => ({}));
      if (!confirm(`${body.error}\n\nΝα διαγραφεί οριστικά μαζί με όλο το ιστορικό του;`)) return;
      res = await fetch(`/api/students/${id}?force=1`, { method: "DELETE" });
    }
    loadStudents();
  }

  async function openReturning() {
    setShowReturning(v => !v);
    if (!returning) {
      const res = await fetch("/api/students?available=1");
      if (res.ok) setReturning(await res.json());
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Μαθητές</h1>
          <p className="text-gray-500 mt-1">{students.length} εγγεγραμμένοι</p>
        </div>
        <div className="flex gap-2 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={listSearch}
              onChange={e => setListSearch(e.target.value)}
              placeholder="Αναζήτηση μαθητή..."
              className="pl-9 w-56"
            />
          </div>
          <Button variant="outline" onClick={openReturning}>Προσθήκη παλιού μαθητή</Button>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4 mr-2" />
            Νέος Μαθητής
          </Button>
        </div>
      </div>

      {showReturning && (
        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="text-sm text-blue-900 mb-2">
            Μαθητές που υπάρχουν στη βάση αλλά δεν συμμετέχουν σε αυτό το έτος. Τα στοιχεία τους διατηρούνται· διαλέγεις τάξη και μαθήματα από την καρτέλα τους.
          </p>
          <Input value={returningSearch} onChange={e => setReturningSearch(e.target.value)} placeholder="Αναζήτηση..." className="mb-2 max-w-xs bg-white" />
          <div className="max-h-56 overflow-y-auto bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
            {(returning ?? [])
              .filter(r => r.user.name.toLowerCase().includes(returningSearch.toLowerCase()))
              .map(r => (
                <a key={r.id} href={`/admin/students/${r.id}`} className="flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50">
                  <span className="font-medium text-gray-800">{r.user.name}</span>
                  <span className="text-xs text-gray-400">{r.years[0] ? `${r.years[0].classYear} (${r.years[0].schoolYear.name})` : ""}</span>
                </a>
              ))}
            {returning && returning.length === 0 && <p className="px-3 py-3 text-sm text-gray-400">Όλοι οι μαθητές συμμετέχουν ήδη σε αυτό το έτος.</p>}
          </div>
        </div>
      )}

      {/* Student Creation Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="mb-6 border-blue-200">
              <CardHeader><CardTitle>Εγγραφή Νέου Μαθητή</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">

                  {/* Σχολικά */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Σχολικά Στοιχεία</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Τάξη</label>
                        <select className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={form.classYear} onChange={e => setForm({ ...form, classYear: e.target.value, direction: "" })}>
                          {CLASS_YEARS.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      {needsDirection && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Κατεύθυνση</label>
                          <select className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value })} required>
                            <option value="">-- Επιλέξτε --</option>
                            {directions.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                      )}
                      <MultiGroupSelect
                        groups={groups}
                        selectedIds={form.groupIds}
                        onChange={ids => setForm({ ...form, groupIds: ids })}
                      />
                    </div>
                  </div>

                  {/* Σύνδεση */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Στοιχεία Σύνδεσης</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Εμφανιζόμενο Όνομα</label>
                        <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Αν κενό: Όνομα + Επώνυμο" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Username *</label>
                        <Input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required placeholder="π.χ. gpapadopoulos" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Κωδικός *</label>
                        <Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required placeholder="Αρχικός κωδικός" />
                      </div>
                    </div>
                  </div>

                  {/* Πλήρη στοιχεία — collapsible */}
                  <div>
                    <button type="button" onClick={() => setShowExtra(!showExtra)}
                      className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800">
                      <ChevronDown className={`w-4 h-4 transition-transform ${showExtra ? "rotate-180" : ""}`} />
                      Πλήρη Στοιχεία Μαθητή {!showExtra && "(Προαιρετικό)"}
                    </button>
                    <AnimatePresence>
                      {showExtra && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="mt-4 space-y-4">
                            <div>
                              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Στοιχεία Μαθητή</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {[
                                  { label: "Όνομα", key: "firstName", ph: "Γεώργιος" },
                                  { label: "Επώνυμο", key: "lastName", ph: "Παπαδόπουλος" },
                                  { label: "Τηλέφωνο", key: "phone", ph: "69xxxxxxxx" },
                                  { label: "Email", key: "email", ph: "student@email.com" },
                                  { label: "Τόπος Κατοικίας", key: "address", ph: "Οδός, Πόλη" },
                                ].map(f => (
                                  <div key={f.key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                                    <Input value={(form as any)[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.ph} />
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Στοιχεία Πατέρα</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Ονοματεπώνυμο Πατέρα</label>
                                  <Input value={form.fatherName} onChange={e => setForm({ ...form, fatherName: e.target.value })} placeholder="Ονοματεπώνυμο" />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Τηλέφωνο Πατέρα</label>
                                  <Input value={form.fatherPhone} onChange={e => setForm({ ...form, fatherPhone: e.target.value })} placeholder="69xxxxxxxx" />
                                </div>
                                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer h-10">
                                  <input type="radio" name="primaryContact" checked={form.primaryContact === "FATHER"}
                                    onChange={() => setForm({ ...form, primaryContact: "FATHER" })}
                                    className="w-4 h-4 text-blue-600" />
                                  Κύριο τηλέφωνο επικοινωνίας ανάγκης
                                </label>
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Στοιχεία Μητέρας</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Ονοματεπώνυμο Μητέρας</label>
                                  <Input value={form.motherName} onChange={e => setForm({ ...form, motherName: e.target.value })} placeholder="Ονοματεπώνυμο" />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Τηλέφωνο Μητέρας</label>
                                  <Input value={form.motherPhone} onChange={e => setForm({ ...form, motherPhone: e.target.value })} placeholder="69xxxxxxxx" />
                                </div>
                                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer h-10">
                                  <input type="radio" name="primaryContact" checked={form.primaryContact === "MOTHER"}
                                    onChange={() => setForm({ ...form, primaryContact: "MOTHER" })}
                                    className="w-4 h-4 text-blue-600" />
                                  Κύριο τηλέφωνο επικοινωνίας ανάγκης
                                </label>
                              </div>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Email Γονέα / Κηδεμόνα</label>
                              <Input value={form.parentEmail} onChange={e => setForm({ ...form, parentEmail: e.target.value })} placeholder="parent@email.com" className="sm:max-w-sm" />
                            </div>
                            <div>
                              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Φορολογικά Στοιχεία</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">ΑΦΜ</label>
                                  <Input value={form.afm} onChange={e => setForm({ ...form, afm: e.target.value })} placeholder="π.χ. 123456789" />
                                </div>
                                <div className="flex items-center gap-4 h-10">
                                  <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer">
                                    <input type="radio" name="afmOwner" checked={form.afmOwner === "FATHER"}
                                      onChange={() => setForm({ ...form, afmOwner: "FATHER" })}
                                      className="w-4 h-4 text-blue-600" />
                                    Πατέρα
                                  </label>
                                  <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer">
                                    <input type="radio" name="afmOwner" checked={form.afmOwner === "MOTHER"}
                                      onChange={() => setForm({ ...form, afmOwner: "MOTHER" })}
                                      className="w-4 h-4 text-blue-600" />
                                    Μητέρας
                                  </label>
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">ΔΟΥ</label>
                                  <Input value={form.doy} onChange={e => setForm({ ...form, doy: e.target.value })} placeholder="π.χ. Α' Αθηνών" />
                                </div>
                              </div>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Σχόλια / Παρατηρήσεις</label>
                              <textarea value={form.comments} onChange={e => setForm({ ...form, comments: e.target.value })}
                                rows={3} placeholder="Ελεύθερη καταγραφή..."
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y" />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Μαθήματα */}
                  {subjectRows.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Μαθήματα & Ετήσιο Κόστος</h3>
                        {totalAnnual > 0 && (
                          <span className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
                            Σύνολο: {totalAnnual.toFixed(2)}€/έτος
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {subjectRows.map((row, idx) => (
                          <div key={`${row.subject}-${idx}`}
                            className={`flex flex-col gap-2 p-3 rounded-xl border transition-colors ${row.checked ? "border-blue-300 bg-blue-50" : "border-gray-200"}`}>
                            <div className="flex items-center gap-3">
                              <input type="checkbox" checked={row.checked} onChange={() => toggleSubject(idx)}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600" />
                              <span className={`text-sm font-medium flex-1 ${row.checked ? "text-blue-800" : "text-gray-600"}`}>
                                {row.subject === "Ειδικότητα" ? "Ειδικότητα (ΕΠΑΛ)" : row.subject}
                              </span>
                              {row.checked && (
                                <Input type="number" value={row.annualCost}
                                  onChange={e => setField(idx, "annualCost", e.target.value)}
                                  placeholder="€/έτος" min="0" step="10" className="w-28 h-8 text-sm" />
                              )}
                            </div>
                            {row.checked && row.subject === "Ειδικότητα" && (
                              <Input value={row.specialtyName} onChange={e => setField(idx, "specialtyName", e.target.value)}
                                placeholder="Όνομα ειδικότητας" className="text-sm h-8" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <Button type="submit" disabled={loading}>{loading ? "Δημιουργία..." : "Δημιουργία Μαθητή"}</Button>
                    <Button type="button" variant="ghost" onClick={() => { setShowForm(false); setShowExtra(false); }}>Ακύρωση</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════ Λίστα Μαθητών: αναζήτηση ή τάξη → τμήματα ═══════════════ */}
      {students.length === 0 ? (
        <Card>
          <CardContent className="pt-5">
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-400">Δεν υπάρχουν μαθητές ακόμα.</p>
            </div>
          </CardContent>
        </Card>
      ) : listSearch.trim() ? (
        <Card>
          <CardContent className="pt-5">
            <SearchResults students={students} query={listSearch} onDelete={handleDelete} />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {CLASS_YEARS.map(year => {
            const count = students.filter(s => s.classYear === year).length;
            const isOpen = openYear === year;
            return (
              <div key={year} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div
                  className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none"
                  onClick={() => setOpenYear(isOpen ? null : year)}
                >
                  <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{year}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{count} μαθητές</p>
                  </div>
                  {isOpen ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                </div>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-gray-100">
                      <div className="p-5">
                        <YearStudentList year={year} students={students} onDelete={handleDelete} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Λίστα Μαθητών helpers ────────────────────────────────────────────────────

function YearStudentList({ year, students, onDelete }: {
  year: string;
  students: Student[];
  onDelete: (id: string, name: string) => void;
}) {
  const yearNode = useMemo(() => buildYearNode(year, students), [year, students]);
  if (yearNode.total === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">Κανένας μαθητής σε αυτή την τάξη.</p>;
  }
  return (
    <div className="space-y-4">
      {yearNode.groups.map(g => (
        <div key={g.key}>
          <h4 className={`text-xs font-semibold uppercase tracking-wide mb-1.5 ${g.key === NO_GROUP_KEY ? "text-gray-400" : "text-purple-600"}`}>
            {g.label} <span className="text-gray-300 font-normal">({g.students.length})</span>
          </h4>
          <div className="space-y-0.5">
            {g.students.map(s => <StudentRow key={s.id} student={s} onDelete={onDelete} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function SearchResults({ students, query, onDelete }: {
  students: Student[];
  query: string;
  onDelete: (id: string, name: string) => void;
}) {
  const q = query.trim().toLowerCase();
  const matches = students
    .filter(s => s.user.name.toLowerCase().includes(q))
    .sort((a, b) => a.user.name.localeCompare(b.user.name, "el"));
  if (matches.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">Δεν βρέθηκε μαθητής.</p>;
  }
  return (
    <div className="space-y-0.5">
      {matches.map(s => <StudentRow key={s.id} student={s} onDelete={onDelete} showClassYear />)}
    </div>
  );
}

function StudentRow({ student, onDelete, showClassYear }: {
  student: Student;
  onDelete: (id: string, name: string) => void;
  showClassYear?: boolean;
}) {
  const groupNames = student.groups.map(g => g.group.name);
  return (
    <div className="flex items-center justify-between gap-2 py-2 px-2 rounded-lg hover:bg-gray-50 border-b border-gray-50 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-900">
          {student.user.name}
          {student.endedAt && (
            <span className="ml-2 text-[11px] font-normal text-red-600 bg-red-50 rounded-full px-2 py-0.5">
              διέκοψε {new Date(student.endedAt).toLocaleDateString("el-GR", { timeZone: "UTC" })}
            </span>
          )}
        </p>
        <p className="text-xs text-gray-400 flex items-center gap-2 flex-wrap mt-0.5">
          {showClassYear && <span>{student.classYear}{groupNames.length > 0 && ` · ${groupNames.join(", ")}`}</span>}
          <span className="flex items-center gap-1"><Key className="w-2.5 h-2.5" />{student.user.username}</span>
        </p>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        <Link href={`/admin/students/${student.id}`}>
          <Button size="icon" variant="ghost" className="h-7 w-7" title="Καρτέλα">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </Link>
        <Button size="icon" variant="ghost" onClick={() => onDelete(student.id, student.user.name)}
          className="h-7 w-7 text-red-400 hover:bg-red-50" title="Διαγραφή">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
