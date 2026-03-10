
-- Drop ALL restrictive policies and recreate as PERMISSIVE

-- activity_logs
DROP POLICY IF EXISTS "admin_all_activity_logs" ON public.activity_logs;
DROP POLICY IF EXISTS "anon_insert_activity_logs" ON public.activity_logs;
CREATE POLICY "admin_all_activity_logs" ON public.activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_insert_activity_logs" ON public.activity_logs FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_read_activity_logs" ON public.activity_logs FOR SELECT TO anon USING (true);

-- qualified_teams
DROP POLICY IF EXISTS "admin_all_qualified_teams" ON public.qualified_teams;
DROP POLICY IF EXISTS "anon_read_qualified_teams" ON public.qualified_teams;
CREATE POLICY "admin_all_qualified_teams" ON public.qualified_teams FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_read_qualified_teams" ON public.qualified_teams FOR SELECT TO anon USING (true);

-- questions
DROP POLICY IF EXISTS "admin_all_questions" ON public.questions;
DROP POLICY IF EXISTS "anon_read_questions" ON public.questions;
CREATE POLICY "admin_all_questions" ON public.questions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_read_questions" ON public.questions FOR SELECT TO anon USING (true);

-- round3_config
DROP POLICY IF EXISTS "admin_all_round3_config" ON public.round3_config;
DROP POLICY IF EXISTS "anon_read_round3_config" ON public.round3_config;
CREATE POLICY "admin_all_round3_config" ON public.round3_config FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_read_round3_config" ON public.round3_config FOR SELECT TO anon USING (true);

-- round3_submissions
DROP POLICY IF EXISTS "admin_all_round3_submissions" ON public.round3_submissions;
DROP POLICY IF EXISTS "anon_insert_round3_submissions" ON public.round3_submissions;
DROP POLICY IF EXISTS "anon_read_round3_submissions" ON public.round3_submissions;
CREATE POLICY "admin_all_round3_submissions" ON public.round3_submissions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_insert_round3_submissions" ON public.round3_submissions FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_read_round3_submissions" ON public.round3_submissions FOR SELECT TO anon USING (true);

-- round_state
DROP POLICY IF EXISTS "admin_all_round_state" ON public.round_state;
DROP POLICY IF EXISTS "anon_read_round_state" ON public.round_state;
CREATE POLICY "admin_all_round_state" ON public.round_state FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_read_round_state" ON public.round_state FOR SELECT TO anon USING (true);

-- submissions
DROP POLICY IF EXISTS "admin_all_submissions" ON public.submissions;
DROP POLICY IF EXISTS "anon_insert_submissions" ON public.submissions;
DROP POLICY IF EXISTS "anon_read_submissions" ON public.submissions;
CREATE POLICY "admin_all_submissions" ON public.submissions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_insert_submissions" ON public.submissions FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_read_submissions" ON public.submissions FOR SELECT TO anon USING (true);

-- teams
DROP POLICY IF EXISTS "admin_all_teams" ON public.teams;
DROP POLICY IF EXISTS "anon_read_teams" ON public.teams;
DROP POLICY IF EXISTS "anon_update_teams" ON public.teams;
CREATE POLICY "admin_all_teams" ON public.teams FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "anon_read_teams" ON public.teams FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_teams" ON public.teams FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_insert_teams" ON public.teams FOR INSERT TO anon WITH CHECK (true);
