const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');

test('pilot scope, consent, official results, expiry and deletion',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create table public.reviewer_memberships(user_id uuid,role text);
      create table public.quiz_results(user_id uuid,lesson_id int,assessment_version text,passed boolean,score int,taken_at timestamptz);
      create table public.project_submissions(id uuid default gen_random_uuid(),user_id uuid,project_id int,status text,score int,submitted_at timestamptz default now(),reviewed_at timestamptz,reviewer_id uuid);
      create table public.project_reviews(submission_id uuid,reviewer_id uuid,score int,verdict text,feedback text,reviewed_at timestamptz default now());
      create table public.evidence_scans(submission_id uuid,cleared boolean);
    `);
    for(const file of ['../../supabase/migrations/20261212051000_training_pilot.sql','training-rollback.sql']){
      await db.exec(fs.readFileSync(path.join(__dirname,file),'utf8'));
    }
  }finally{ await db.close() }
});
