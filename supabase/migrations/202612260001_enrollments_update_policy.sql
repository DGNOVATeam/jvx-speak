DROP POLICY IF EXISTS "enrollments_own_update" ON core_learning.enrollments;
CREATE POLICY "enrollments_own_update"
  ON core_learning.enrollments
  FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());
