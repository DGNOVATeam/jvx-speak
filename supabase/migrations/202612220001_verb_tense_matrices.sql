-- ============================================================================
-- Matriz Interativa dos 13 Tempos Verbais (cache permanente global por verbo)
-- ============================================================================

CREATE TABLE IF NOT EXISTS core_curriculum.vocabulary_verb_matrices (
  word_id uuid PRIMARY KEY REFERENCES core_curriculum.vocabulary_words(id) ON DELETE CASCADE,
  base_form text NOT NULL,
  past_simple text NOT NULL,
  past_participle text NOT NULL,
  gerund text NOT NULL,
  is_irregular boolean NOT NULL DEFAULT false,
  ipa text NOT NULL DEFAULT '',
  translation_pt text NOT NULL DEFAULT '',
  anchor_phrase_pt text NOT NULL DEFAULT '',
  tenses jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE core_curriculum.vocabulary_verb_matrices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_verb_matrices" ON core_curriculum.vocabulary_verb_matrices;
CREATE POLICY "authenticated_read_verb_matrices"
  ON core_curriculum.vocabulary_verb_matrices
  FOR SELECT
  TO authenticated
  USING (true);

GRANT SELECT ON core_curriculum.vocabulary_verb_matrices TO authenticated;
GRANT ALL ON core_curriculum.vocabulary_verb_matrices TO service_role;
