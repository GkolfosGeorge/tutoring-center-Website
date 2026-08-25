"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

type Question = { id: string; text: string };
type Teacher = { id: string; name: string; subject: string };

const SCALE_LABELS: Record<number, string> = {
  1: "Καθόλου / Απαράδεκτη",
  2: "Λίγο / Μη ικανοποιητική",
  3: "Μέτρια",
  4: "Πολύ / Ικανοποιητική",
  5: "Πάρα πολύ / Πολύ καλή",
};

function ScalePicker({
  value,
  onChange,
}: {
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          title={SCALE_LABELS[n]}
          onClick={() => onChange(n)}
          className={`h-10 w-10 rounded-full text-sm font-semibold border transition-colors touch-manipulation ${
            value === n
              ? "bg-blue-600 border-blue-600 text-white"
              : "bg-white border-gray-300 text-gray-600 hover:border-blue-400"
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function QuestionBlock({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <div className="py-4 border-b border-gray-100 last:border-0">
      <p className="text-sm font-medium text-gray-800 mb-3">{question.text}</p>
      <ScalePicker value={value} onChange={onChange} />
    </div>
  );
}

type Step =
  | { type: "consent" }
  | { type: "teacher"; teacher: Teacher }
  | { type: "self" }
  | { type: "institution" }
  | { type: "done" };

export default function EvaluationFormClient({
  teachers,
  teacherQuestions,
  selfQuestions,
  institutionQuestions,
  portalQuestions,
}: {
  teachers: Teacher[];
  teacherQuestions: Question[];
  selfQuestions: Question[];
  institutionQuestions: Question[];
  portalQuestions: Question[];
}) {
  const steps: Step[] = useMemo(
    () => [
      { type: "consent" },
      ...teachers.map((t) => ({ type: "teacher" as const, teacher: t })),
      { type: "self" },
      { type: "institution" },
    ],
    [teachers]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [consented, setConsented] = useState(false);
  const [studentName, setStudentName] = useState("");

  const [teacherAnswers, setTeacherAnswers] = useState<Record<string, Record<string, number>>>({});
  const [teacherComments, setTeacherComments] = useState<Record<string, string>>({});
  const [selfAnswers, setSelfAnswers] = useState<Record<string, number>>({});
  const [selfComment, setSelfComment] = useState("");
  const [institutionAnswers, setInstitutionAnswers] = useState<Record<string, number>>({});
  const [portalAnswers, setPortalAnswers] = useState<Record<string, number>>({});
  const [institutionComment, setInstitutionComment] = useState("");

  const step = steps[stepIndex];

  function setTeacherAnswer(teacherId: string, questionId: string, value: number) {
    setTeacherAnswers((prev) => ({
      ...prev,
      [teacherId]: { ...(prev[teacherId] ?? {}), [questionId]: value },
    }));
  }

  function isStepComplete(): boolean {
    if (step.type === "consent") return consented;
    if (step.type === "teacher") {
      const answers = teacherAnswers[step.teacher.id] ?? {};
      return teacherQuestions.every((q) => answers[q.id] !== undefined);
    }
    if (step.type === "self") {
      return selfQuestions.every((q) => selfAnswers[q.id] !== undefined);
    }
    if (step.type === "institution") {
      return (
        institutionQuestions.every((q) => institutionAnswers[q.id] !== undefined) &&
        portalQuestions.every((q) => portalAnswers[q.id] !== undefined)
      );
    }
    return true;
  }

  async function handleNext() {
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/evaluation/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName,
          teacherAnswers: teachers.map((t) => ({
            teacherId: t.id,
            values: teacherAnswers[t.id] ?? {},
            comment: teacherComments[t.id],
          })),
          selfAnswers,
          selfComment,
          institutionAnswers,
          portalAnswers,
          institutionComment,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Κάτι πήγε στραβά");
      }
      setSubmitted(true);
    } catch (e: any) {
      setError(e.message ?? "Κάτι πήγε στραβά");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <CheckCircle2 className="w-12 h-12 text-blue-600 mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Ευχαριστούμε για την αξιολόγηση</h1>
        <p className="text-sm text-gray-500">Η γνώμη σας βοηθά το φροντιστήριο να βελτιώνεται.</p>
      </div>
    );
  }

  const progress = Math.round(((stepIndex + (step.type === "consent" ? 0 : 1)) / steps.length) * 100);

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-1">Αξιολόγηση εκπαιδευτικού έργου</h1>
      <p className="text-sm text-gray-500 mb-6">Η συμμετοχή σας είναι ανώνυμη.</p>

      {step.type !== "consent" && (
        <div className="w-full h-1.5 bg-gray-100 rounded-full mb-6 overflow-hidden">
          <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {step.type === "consent" && "Πριν ξεκινήσετε"}
            {step.type === "teacher" && `${step.teacher.name} — ${step.teacher.subject}`}
            {step.type === "self" && "Αυτοαξιολόγηση"}
            {step.type === "institution" && "Το φροντιστήριο & το online portal"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {step.type === "consent" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 leading-relaxed">
                Η αξιολόγηση είναι ανώνυμη — δεν καταγράφεται κανένα στοιχείο που να σας ταυτοποιεί, παρά
                μόνο η τάξη σας. Η αναγραφή ονόματος παρακάτω είναι προαιρετική.
              </p>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Ονοματεπώνυμο (προαιρετικό)
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="π.χ. Γιάννης Παπαδόπουλος"
                />
              </div>
              <label className="flex items-start gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={consented}
                  onChange={(e) => setConsented(e.target.checked)}
                  className="mt-0.5"
                />
                Κατανοώ ότι η αξιολόγηση είναι ανώνυμη και συμφωνώ να συμμετάσχω.
              </label>
            </div>
          )}

          {step.type === "teacher" &&
            teacherQuestions.map((q) => (
              <QuestionBlock
                key={q.id}
                question={q}
                value={teacherAnswers[step.teacher.id]?.[q.id]}
                onChange={(v) => setTeacherAnswer(step.teacher.id, q.id, v)}
              />
            ))}
          {step.type === "teacher" && (
            <div className="pt-4">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Σχόλιο για τον/την καθηγητή/τρια (προαιρετικό)
              </label>
              <textarea
                value={teacherComments[step.teacher.id] ?? ""}
                onChange={(e) =>
                  setTeacherComments((prev) => ({ ...prev, [step.teacher.id]: e.target.value }))
                }
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {step.type === "self" && (
            <>
              {selfQuestions.map((q) => (
                <QuestionBlock
                  key={q.id}
                  question={q}
                  value={selfAnswers[q.id]}
                  onChange={(v) => setSelfAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
              ))}
              <div className="pt-4">
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Σχόλιο (προαιρετικό)
                </label>
                <textarea
                  value={selfComment}
                  onChange={(e) => setSelfComment(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          )}

          {step.type === "institution" && (
            <>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                Το φροντιστήριο
              </p>
              {institutionQuestions.map((q) => (
                <QuestionBlock
                  key={q.id}
                  question={q}
                  value={institutionAnswers[q.id]}
                  onChange={(v) => setInstitutionAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
              ))}
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1 mt-4">
                Το online portal
              </p>
              {portalQuestions.map((q) => (
                <QuestionBlock
                  key={q.id}
                  question={q}
                  value={portalAnswers[q.id]}
                  onChange={(v) => setPortalAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
              ))}
              <div className="pt-4">
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Τελικό σχόλιο (προαιρετικό)
                </label>
                <textarea
                  value={institutionComment}
                  onChange={(e) => setInstitutionComment(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

      <div className="flex items-center justify-between mt-6">
        <Button
          type="button"
          variant="outline"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        >
          Πίσω
        </Button>
        <Button type="button" disabled={!isStepComplete() || submitting} onClick={handleNext}>
          {stepIndex === steps.length - 1 ? (submitting ? "Αποστολή..." : "Υποβολή") : "Επόμενο"}
        </Button>
      </div>
    </div>
  );
}
