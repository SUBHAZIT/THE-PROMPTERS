
-- Drop the restrictive policy
DROP POLICY IF EXISTS "allow_all_questions" ON public.questions;

-- Disable and re-enable RLS to ensure clean state
ALTER TABLE public.questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- Create a truly PERMISSIVE policy (explicit)
CREATE POLICY "public_all_questions" ON public.questions
  AS PERMISSIVE
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);
