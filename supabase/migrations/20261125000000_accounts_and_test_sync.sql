-- Private per-user test library, attempt history, and PDF storage.
create table if not exists public.exams (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  sha256 text not null,
  pdf_path text,
  data jsonb not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (id, user_id)
);

create index if not exists exams_user_updated_idx on public.exams (user_id, updated_at desc);
create index if not exists exams_user_sha_idx on public.exams (user_id, sha256);

create table if not exists public.attempts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id uuid not null,
  data jsonb not null,
  started_at timestamptz not null,
  submitted_at timestamptz,
  updated_at timestamptz not null,
  constraint attempts_exam_owner_fk foreign key (exam_id, user_id)
    references public.exams(id, user_id) on delete cascade
);

create index if not exists attempts_user_started_idx on public.attempts (user_id, started_at desc);
create index if not exists attempts_exam_idx on public.attempts (exam_id);

alter table public.exams enable row level security;
alter table public.attempts enable row level security;

create policy "Users read own exams" on public.exams for select to authenticated using (user_id = (select auth.uid()));
create policy "Users insert own exams" on public.exams for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own exams" on public.exams for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own exams" on public.exams for delete to authenticated using (user_id = (select auth.uid()));
create policy "Users read own attempts" on public.attempts for select to authenticated using (user_id = (select auth.uid()));
create policy "Users insert own attempts" on public.attempts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own attempts" on public.attempts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own attempts" on public.attempts for delete to authenticated using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exam-pdfs', 'exam-pdfs', false, 4194304, array['application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Users read own exam PDFs" on storage.objects for select to authenticated
  using (bucket_id = 'exam-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own exam PDFs" on storage.objects for insert to authenticated
  with check (bucket_id = 'exam-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update own exam PDFs" on storage.objects for update to authenticated
  using (bucket_id = 'exam-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'exam-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own exam PDFs" on storage.objects for delete to authenticated
  using (bucket_id = 'exam-pdfs' and (storage.foldername(name))[1] = (select auth.uid())::text);
