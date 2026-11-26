"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Search } from "lucide-react";
import { ExamCard } from "@/components/exam-card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/local/db";

export default function LibraryPage() {
  const [query, setQuery] = useState("");
  const data = useLiveQuery(async () => ({
    exams: await db.exams.orderBy("createdAt").reverse().toArray(),
    attempts: await db.attempts.toArray(),
  }), []);
  const normalizedQuery = query.toLowerCase();
  const exams = (data?.exams ?? []).filter((exam) => !query
    || exam.title.toLowerCase().includes(normalizedQuery)
    || exam.fileName.toLowerCase().includes(normalizedQuery)
    || exam.testCode?.includes(query)
    || exam.category?.toLowerCase().includes(normalizedQuery));

  return <div>
    <div className="flex items-end justify-between">
      <div><p className="text-sm font-semibold text-primary">Saved tests</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Exam library</h1></div>
      <BookOpen className="size-7 text-muted-foreground" />
    </div>
    <div className="relative mt-7 max-w-lg"><Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-10" placeholder="Search title, filename, or test code…" /></div>
    <div className="mt-6 grid gap-4 lg:grid-cols-2">{exams.map((exam) => {
      const attempts = (data?.attempts ?? []).filter((attempt) => attempt.examId === exam.id);
      const latest = attempts.filter((attempt) => attempt.status !== "in_progress").sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      return <ExamCard key={exam.id} id={exam.id} title={exam.title} category={exam.category} questionCount={exam.questions.length} createdAt={exam.createdAt} unresolved={exam.questions.some((question) => question.extractionStatus !== "validated")} fileName={exam.fileName} testCode={exam.testCode} latestScore={latest?.percentage ?? null} attempts={attempts.length} />;
    })}</div>
    {data && !exams.length && <p className="mt-12 text-center text-sm text-muted-foreground">No saved exams match this search.</p>}
  </div>;
}
