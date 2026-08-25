"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { Download, ChevronDown } from "lucide-react";
import { CLASS_YEAR_LABELS } from "@/lib/evaluationClassYear";

const CLASS_YEAR_ORDER = Object.keys(CLASS_YEAR_LABELS) as (keyof typeof CLASS_YEAR_LABELS)[];

type QuestionAvg = { q?: string; text?: string; avg: number | null };
type TeacherStat = {
  id: string;
  name: string;
  subject: string;
  avg: number | null;
  n: number;
  questions: { text: string; avg: number | null }[];
};
type StatsResponse = {
  classYear: string;
  submissionCount: number;
  gradeCounts: { classYear: string; label: string; count: number }[];
  teacherStats: TeacherStat[];
  institutionQuestions: QuestionAvg[];
  portalQuestions: QuestionAvg[];
  comments: string[];
};

function scoreColor(avg: number | null | undefined) {
  if (avg == null) return "#9ca3af";
  if (avg >= 4) return "#16a34a";
  if (avg >= 3) return "#d97706";
  return "#dc2626";
}

function ScoreBar({ value }: { value: number | null }) {
  const pct = value ? (value / 5) * 100 : 0;
  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: scoreColor(value) }} />
    </div>
  );
}

function QuestionChart({ data }: { data: { q: string; avg: number }[] }) {
  if (data.length === 0) return <p className="text-sm text-gray-400">Καμία απάντηση ακόμα.</p>;
  return (
    <ResponsiveContainer width="100%" height={data.length * 42 + 20}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
        <XAxis type="number" domain={[0, 5]} tick={{ fontSize: 11, fill: "#9ca3af" }} />
        <YAxis type="category" dataKey="q" width={190} tick={{ fontSize: 12, fill: "#374151" }} />
        <Tooltip
          formatter={(v: any) => [Number(v).toFixed(1), "Μ.Ο."]}
          contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
        />
        <Bar dataKey="avg" radius={[0, 4, 4, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={scoreColor(d.avg)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function EvaluationDashboardClient() {
  const [classYear, setClassYear] = useState<string>(CLASS_YEAR_ORDER[3]); // A_LYKEIOU
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedTeacher, setExpandedTeacher] = useState<string | null>(null);

  const loadStats = useCallback((cy: string) => {
    setLoading(true);
    fetch(`/api/evaluation/stats?classYear=${cy}`)
      .then((r) => r.json())
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats(classYear);
  }, [classYear, loadStats]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-semibold text-gray-900">Αξιολόγηση εκπαιδευτικού έργου</h1>
        <a
          href={`/api/evaluation/stats/export?classYear=${classYear}`}
          className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-md border border-gray-300 text-gray-600 bg-white hover:bg-gray-50"
        >
          <Download size={14} /> Εξαγωγή CSV
        </a>
      </div>
      <p className="text-sm text-gray-500 mb-5">Συγκεντρωτικά αποτελέσματα, ανά τάξη.</p>

      <div className="flex flex-wrap gap-2 mb-6">
        {stats?.gradeCounts.map((g) => (
          <button
            key={g.classYear}
            type="button"
            onClick={() => setClassYear(g.classYear)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border touch-manipulation ${
              classYear === g.classYear
                ? "bg-blue-600 border-blue-600 text-white"
                : "bg-white border-gray-300 text-gray-600"
            }`}
          >
            {g.label}
            <span className={`ml-1.5 text-xs ${classYear === g.classYear ? "text-white/70" : "text-gray-400"}`}>
              {g.count}
            </span>
          </button>
        ))}
      </div>

      {loading || !stats ? (
        <p className="text-sm text-gray-400">Φόρτωση...</p>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Απαντήσεις — {CLASS_YEAR_LABELS[classYear as keyof typeof CLASS_YEAR_LABELS]}</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.submissionCount}</p>
            </div>
            <p className="text-xs text-gray-400 max-w-[55%] text-right">
              Στατιστικά μόνο ανά τάξη — όχι ανά τμήμα.
            </p>
          </div>

          {/* Per-teacher table */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-800 mb-4">Ανά καθηγητή</h2>

            {stats.teacherStats.length === 0 && (
              <p className="text-sm text-gray-400">Καμία απάντηση για καθηγητή ακόμα σε αυτή την τάξη.</p>
            )}

            <div className="space-y-1">
              {stats.teacherStats.map((t) => {
                const isOpen = expandedTeacher === t.id;
                return (
                  <div key={t.id} className="border-b border-gray-100 last:border-0">
                    <button
                      type="button"
                      onClick={() => setExpandedTeacher(isOpen ? null : t.id)}
                      className="w-full flex items-center justify-between py-3 text-left touch-manipulation"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">{t.name}</p>
                        <p className="text-xs text-gray-500">
                          {t.subject} · {t.n} απαντήσεις
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24">
                          <ScoreBar value={t.avg} />
                        </div>
                        <span className="text-sm font-semibold text-gray-800 w-8 text-right">
                          {t.avg?.toFixed(1) ?? "—"}
                        </span>
                        <ChevronDown
                          size={16}
                          className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </div>
                    </button>
                    {isOpen && (
                      <div className="pb-4 pl-1">
                        <QuestionChart data={t.questions.map((q) => ({ q: q.text, avg: q.avg ?? 0 }))} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Institution */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-800 mb-3">Το φροντιστήριο</h2>
            <QuestionChart data={stats.institutionQuestions.map((q) => ({ q: q.q ?? "", avg: q.avg ?? 0 }))} />
          </div>

          {/* Portal */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-800 mb-3">Το online portal</h2>
            <QuestionChart data={stats.portalQuestions.map((q) => ({ q: q.q ?? "", avg: q.avg ?? 0 }))} />
          </div>

          {/* Free comments */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-800 mb-3">Ελεύθερα σχόλια (ανώνυμα)</h2>
            {stats.comments.length === 0 ? (
              <p className="text-sm text-gray-400">Δεν υπάρχουν σχόλια ακόμα.</p>
            ) : (
              <div className="space-y-2">
                {stats.comments.map((c, i) => (
                  <p key={i} className="text-sm text-gray-600 bg-gray-50 rounded-md p-3 leading-relaxed">
                    &ldquo;{c}&rdquo;
                  </p>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
