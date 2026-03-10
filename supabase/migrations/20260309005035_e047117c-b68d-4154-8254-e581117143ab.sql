
-- Drop all existing restrictive policies on questions
DROP POLICY IF EXISTS "admin_all_questions" ON public.questions;
DROP POLICY IF EXISTS "anon_read_questions" ON public.questions;
DROP POLICY IF EXISTS "anon_insert_questions" ON public.questions;

-- Recreate as PERMISSIVE (default)
CREATE POLICY "allow_all_questions" ON public.questions
  FOR ALL USING (true) WITH CHECK (true);
