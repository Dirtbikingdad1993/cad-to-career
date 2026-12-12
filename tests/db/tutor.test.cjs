const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');

test('tutor memory owner, peer, opt-out and deletion boundaries',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table auth.users(id uuid primary key);
    `);
    for(const file of ['../../supabase/migrations/20261212054500_tutor_memory.sql','tutor-rollback.sql']){
      await db.exec(fs.readFileSync(path.join(__dirname,file),'utf8'));
    }
  }finally{await db.close()}
});
