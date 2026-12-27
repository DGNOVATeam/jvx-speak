CREATE TABLE IF NOT EXISTS core_learning.lesson_progress (
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES core_curriculum.lessons(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  input_done boolean NOT NULL DEFAULT false,
  fixation_done boolean NOT NULL DEFAULT false,
  dialogue_done boolean NOT NULL DEFAULT false,
  best_score numeric(5,2) NOT NULL DEFAULT 0,
  attempts_count integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  last_practiced_at timestamptz NOT NULL DEFAULT now(),
  review_marked_for date,
  review_note text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_student_review
  ON core_learning.lesson_progress (student_id, review_marked_for)
  WHERE review_marked_for IS NOT NULL;

ALTER TABLE core_learning.lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lesson_progress_own_select" ON core_learning.lesson_progress;
CREATE POLICY "lesson_progress_own_select"
  ON core_learning.lesson_progress FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "lesson_progress_own_insert" ON core_learning.lesson_progress;
CREATE POLICY "lesson_progress_own_insert"
  ON core_learning.lesson_progress FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "lesson_progress_own_update" ON core_learning.lesson_progress;
CREATE POLICY "lesson_progress_own_update"
  ON core_learning.lesson_progress FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

GRANT SELECT, INSERT, UPDATE ON core_learning.lesson_progress TO authenticated;
