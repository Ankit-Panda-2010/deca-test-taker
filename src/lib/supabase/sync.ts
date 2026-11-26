"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { db } from "@/lib/local/db";
import type { LocalAttempt, LocalExam } from "@/lib/local/types";

const PDF_BUCKET = "exam-pdfs";

type CloudExamData = Omit<LocalExam, "fileBlob">;
type CloudExamRow = {
  id: string;
  user_id: string;
  sha256: string;
  pdf_path: string | null;
  data: CloudExamData;
  updated_at: string;
};
type CloudAttemptRow = {
  id: string;
  user_id: string;
  exam_id: string;
  data: LocalAttempt;
  updated_at: string;
};

function attemptUpdatedAt(attempt: LocalAttempt) {
  return attempt.updatedAt ?? attempt.submittedAt ?? attempt.startedAt;
}

function toCloudExam(exam: LocalExam, ownerId: string): CloudExamData {
  const { fileBlob, ...data } = exam;
  void fileBlob;
  return { ...data, cloudOwnerId: ownerId };
}

async function uploadExam(client: SupabaseClient, exam: LocalExam, ownerId: string) {
  const pdfPath = exam.fileBlob.size ? `${ownerId}/${exam.id}.pdf` : null;
  if (pdfPath) {
    const { error } = await client.storage.from(PDF_BUCKET).upload(pdfPath, exam.fileBlob, {
      contentType: "application/pdf",
      upsert: true,
    });
    if (error) throw error;
  }
  const data = toCloudExam(exam, ownerId);
  const { error } = await client.from("exams").upsert({
    id: exam.id,
    user_id: ownerId,
    sha256: exam.sha256,
    pdf_path: pdfPath,
    data,
    created_at: exam.createdAt,
    updated_at: exam.updatedAt,
  });
  if (error) throw error;
  if (exam.cloudOwnerId !== ownerId) await db.exams.update(exam.id, { cloudOwnerId: ownerId });
}

async function blobForRemoteExam(client: SupabaseClient, row: CloudExamRow, fallback?: Blob) {
  if (fallback?.size || !row.pdf_path) return fallback ?? new Blob([], { type: "application/pdf" });
  const { data, error } = await client.storage.from(PDF_BUCKET).download(row.pdf_path);
  if (error) return new Blob([], { type: "application/pdf" });
  return data;
}

export async function synchronizeCloudData(client: SupabaseClient, ownerId: string) {
  const [{ data: remoteExamData, error: examError }, { data: remoteAttemptData, error: attemptError }] = await Promise.all([
    client.from("exams").select("id,user_id,sha256,pdf_path,data,updated_at"),
    client.from("attempts").select("id,user_id,exam_id,data,updated_at"),
  ]);
  if (examError) throw examError;
  if (attemptError) throw attemptError;

  const remoteExams = (remoteExamData ?? []) as CloudExamRow[];
  const remoteAttempts = (remoteAttemptData ?? []) as CloudAttemptRow[];
  const localExams = (await db.exams.toArray()).filter((exam) => !exam.cloudOwnerId || exam.cloudOwnerId === ownerId);
  const localAttempts = (await db.attempts.toArray()).filter((attempt) => !attempt.cloudOwnerId || attempt.cloudOwnerId === ownerId);
  const remoteExamMap = new Map(remoteExams.map((exam) => [exam.id, exam]));
  const remoteAttemptMap = new Map(remoteAttempts.map((attempt) => [attempt.id, attempt]));

  for (const local of localExams) {
    const remote = remoteExamMap.get(local.id);
    if (!remote || new Date(local.updatedAt).getTime() > new Date(remote.updated_at).getTime()) {
      await uploadExam(client, local, ownerId);
    } else if (!local.cloudOwnerId) {
      await db.exams.update(local.id, { cloudOwnerId: ownerId });
    }
  }

  for (const remote of remoteExams) {
    const local = localExams.find((exam) => exam.id === remote.id);
    if (!local || new Date(remote.updated_at).getTime() > new Date(local.updatedAt).getTime()) {
      const fileBlob = await blobForRemoteExam(client, remote, local?.fileBlob);
      await db.exams.put({ ...remote.data, id: remote.id, cloudOwnerId: ownerId, fileBlob });
    }
  }

  for (const local of localAttempts) {
    const remote = remoteAttemptMap.get(local.id);
    const updatedAt = attemptUpdatedAt(local);
    if (!remote || new Date(updatedAt).getTime() > new Date(remote.updated_at).getTime()) {
      const data = { ...local, cloudOwnerId: ownerId, updatedAt };
      const { error } = await client.from("attempts").upsert({
        id: local.id,
        user_id: ownerId,
        exam_id: local.examId,
        data,
        started_at: local.startedAt,
        submitted_at: local.submittedAt,
        updated_at: updatedAt,
      });
      if (error) throw error;
      if (!local.cloudOwnerId || !local.updatedAt) await db.attempts.update(local.id, { cloudOwnerId: ownerId, updatedAt });
    } else if (!local.cloudOwnerId) {
      await db.attempts.update(local.id, { cloudOwnerId: ownerId });
    }
  }

  for (const remote of remoteAttempts) {
    const local = localAttempts.find((attempt) => attempt.id === remote.id);
    if (!local || new Date(remote.updated_at).getTime() > new Date(attemptUpdatedAt(local)).getTime()) {
      await db.attempts.put({ ...remote.data, id: remote.id, examId: remote.exam_id, cloudOwnerId: ownerId, updatedAt: remote.updated_at });
    }
  }
}

export async function clearSignedOutAccountCache(ownerId: string) {
  await db.transaction("rw", db.exams, db.attempts, async () => {
    await db.attempts.filter((attempt) => attempt.cloudOwnerId === ownerId).delete();
    await db.exams.filter((exam) => exam.cloudOwnerId === ownerId).delete();
  });
}
