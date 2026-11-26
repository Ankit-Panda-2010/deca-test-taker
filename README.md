# DECA Prep

DECA Prep turns a text-based DECA practice-exam PDF into an interactive test. It works local-first and can use Google sign-in plus Supabase to sync exams, PDFs, attempts, answer reviews, and performance-indicator analytics between devices.

## Data and hosting

- The original PDF, extracted questions, edits, attempts, and results are cached in this browser's IndexedDB database.
- Signed-in users also receive a private Supabase backup. Row-level security restricts database rows and Storage objects to the authenticated owner.
- Unsigned use still works. Clearing browser data removes unsigned work, so keep the original PDFs as backups.

When running locally, PDF parsing happens in the local Next.js process. When deployed to Vercel, a PDF is sent to the Vercel function for deterministic parsing. Signed-in copies are then stored in the private `exam-pdfs` bucket. The upload limit is 4 MB.

## Run it

You need a current Node.js LTS release.

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000). You can import and practice without signing in.

## Supabase and Google sign-in

1. Create a Supabase project.
2. Run [`supabase/migrations/20261125000000_accounts_and_test_sync.sql`](supabase/migrations/20261125000000_accounts_and_test_sync.sql) in the SQL editor, or apply it with the Supabase CLI.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. In Supabase Authentication, enable Google and enter the Google OAuth client ID and secret.
5. In Google Cloud, add the callback URL shown on Supabase's Google provider page as an authorized redirect URI.
6. In Supabase URL Configuration, allow `http://localhost:3000/auth/callback` for development and `https://your-domain/auth/callback` for production.

Only the publishable key belongs in the app. Do not add a service-role key to any `NEXT_PUBLIC_` variable.

## Supported PDFs

The deterministic parser supports text-based DECA-style exams with numbered multiple-choice questions and question-bank exports with `Question`, `Answer`, `Correct Answer`, and `Rationale` sections. It reads A–D options from each uploaded PDF, preserves source page numbers and explanations, and never substitutes questions from another file. Missing keys are shown for review and are never guessed.

Scanned image-only PDFs are intentionally rejected. Run OCR on the PDF first, then import the searchable copy.

## Deploy to Vercel

Import this repository into Vercel, add the two public Supabase environment variables, and deploy with the default Next.js settings. Add the production callback URL to the Supabase redirect allow list. The repository includes the PDF.js worker tracing needed by the extraction route.

## Useful commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Run the supplied sample PDF integration test without copying the PDF into the repository:

```bash
DECA_SAMPLE_PDF_PATH='/Users/ankit/Downloads/deca test.pdf' pnpm test -- sample-pdf.integration
```

## Implementation

- Next.js App Router, React, strict TypeScript, and Tailwind CSS
- Dexie/IndexedDB for the local cache
- Supabase Auth, Postgres, Storage, RLS, and automatic two-way account sync
- PDF.js for server-side text extraction
- Zod for parser and attempt validation
- Vitest for unit and sample-PDF integration tests

The app is intended as a private study tool. Only import documents you are allowed to use.
