-- ============================================================================
-- Migration 202612200001: Vocabulário 2000 (25 Categorias + SRS) + Podcasts RSS
-- + Dictionary Cache + Storage Bucket tts-cache (JVX Turbo)
-- ============================================================================

-- 1. CORE_CURRICULUM: Vocabulary Categories (20 PDF + 5 Expansões Oxford/Longman/AWL)
CREATE TABLE IF NOT EXISTS core_curriculum.vocabulary_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_index integer NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon_name text NOT NULL DEFAULT 'BookOpen',
  source_origin text NOT NULL DEFAULT 'pdf_core' CHECK (source_origin IN ('pdf_core', 'oxford_longman_expansion')),
  cefr_range text NOT NULL DEFAULT 'A1-B2',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. CORE_CURRICULUM: Vocabulary Words (2000 únicas)
CREATE TABLE IF NOT EXISTS core_curriculum.vocabulary_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES core_curriculum.vocabulary_categories(id) ON DELETE CASCADE,
  word text NOT NULL,
  normalized_word text NOT NULL UNIQUE,
  part_of_speech text NOT NULL DEFAULT 'noun',
  cefr_level text NOT NULL DEFAULT 'A1' CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  frequency_rank integer NOT NULL DEFAULT 1,
  ipa text NOT NULL DEFAULT '',
  translation_pt text NOT NULL,
  secondary_meanings_pt text NOT NULL DEFAULT '',
  example_en text NOT NULL DEFAULT '',
  example_pt text NOT NULL DEFAULT '',
  business_example_en text NOT NULL DEFAULT '',
  business_example_pt text NOT NULL DEFAULT '',
  is_enriched boolean NOT NULL DEFAULT false,
  audio_word_url text,
  audio_sentence_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vocab_words_category_rank
  ON core_curriculum.vocabulary_words(category_id, frequency_rank);
CREATE INDEX IF NOT EXISTS idx_vocab_words_cefr
  ON core_curriculum.vocabulary_words(cefr_level);

-- 3. CORE_CURRICULUM: Global Dictionary Cache (Tradução Instantânea compartilhada)
CREATE TABLE IF NOT EXISTS core_curriculum.dictionary_cache (
  normalized_word text PRIMARY KEY,
  word text NOT NULL,
  translation_pt text NOT NULL,
  ipa text NOT NULL DEFAULT '',
  part_of_speech text NOT NULL DEFAULT '',
  example_en text NOT NULL DEFAULT '',
  example_pt text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. CORE_LEARNING: Student SRS Progress for Vocabulary 2000
CREATE TABLE IF NOT EXISTS core_learning.vocabulary_progress (
  student_id uuid NOT NULL REFERENCES core_identity.profiles(id) ON DELETE CASCADE,
  word_id uuid NOT NULL REFERENCES core_curriculum.vocabulary_words(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('unknown', 'passive', 'active')),
  due_at timestamptz NOT NULL DEFAULT now(),
  interval_days integer NOT NULL DEFAULT 0,
  ease_factor numeric(4,2) NOT NULL DEFAULT 2.50,
  repetitions integer NOT NULL DEFAULT 0,
  listening_hits integer NOT NULL DEFAULT 0,
  speaking_hits integer NOT NULL DEFAULT 0,
  context_hits integer NOT NULL DEFAULT 0,
  last_reviewed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, word_id)
);

CREATE INDEX IF NOT EXISTS idx_vocab_progress_student_due
  ON core_learning.vocabulary_progress(student_id, status, due_at);

-- 5. CORE_LEARNING: Daily "1 Frase, 3 Palavras" Production History
CREATE TABLE IF NOT EXISTS core_learning.vocabulary_daily_sentences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES core_identity.profiles(id) ON DELETE CASCADE,
  target_words jsonb NOT NULL DEFAULT '[]'::jsonb,
  student_sentence text NOT NULL,
  ai_score integer NOT NULL DEFAULT 0,
  ai_feedback_pt text NOT NULL DEFAULT '',
  corrected_sentence text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vocab_daily_sentences_student
  ON core_learning.vocabulary_daily_sentences(student_id, created_at DESC);

-- 6. CORE_CURRICULUM: Podcasts RSS (24 podcasts verificados A1-C2)
CREATE TABLE IF NOT EXISTS core_curriculum.podcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  cefr_level text NOT NULL CHECK (cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  accent text NOT NULL DEFAULT 'Global',
  category_tag text NOT NULL DEFAULT 'Geral',
  description_pt text NOT NULL DEFAULT '',
  rss_url text NOT NULL,
  website_url text NOT NULL DEFAULT '',
  transcript_url text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  avg_duration_min integer NOT NULL DEFAULT 15,
  order_index integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_podcasts_level
  ON core_curriculum.podcasts(cefr_level, order_index);

-- 7. CORE_CURRICULUM: Podcast Episodes Cache (RSS + Transcript + Study Guide IA)
CREATE TABLE IF NOT EXISTS core_curriculum.podcast_episodes_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  podcast_id uuid NOT NULL REFERENCES core_curriculum.podcasts(id) ON DELETE CASCADE,
  guid text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  audio_url text NOT NULL,
  duration_seconds integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  image_url text NOT NULL DEFAULT '',
  transcript_url text NOT NULL DEFAULT '',
  transcript_text text,
  study_guide jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (podcast_id, guid)
);

CREATE INDEX IF NOT EXISTS idx_podcast_episodes_podcast_pub
  ON core_curriculum.podcast_episodes_cache(podcast_id, published_at DESC);

-- 8. CORE_LEARNING: Student Podcast Progress & Notes
CREATE TABLE IF NOT EXISTS core_learning.podcast_progress (
  student_id uuid NOT NULL REFERENCES core_identity.profiles(id) ON DELETE CASCADE,
  episode_id uuid NOT NULL REFERENCES core_curriculum.podcast_episodes_cache(id) ON DELETE CASCADE,
  position_seconds integer NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  quiz_score integer,
  notes text NOT NULL DEFAULT '',
  saved_words jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, episode_id)
);

CREATE INDEX IF NOT EXISTS idx_podcast_progress_student
  ON core_learning.podcast_progress(student_id, updated_at DESC);

-- 9. Grants
GRANT SELECT ON core_curriculum.vocabulary_categories TO authenticated;
GRANT SELECT ON core_curriculum.vocabulary_words TO authenticated;
GRANT SELECT ON core_curriculum.dictionary_cache TO authenticated;
GRANT SELECT ON core_curriculum.podcasts TO authenticated;
GRANT SELECT ON core_curriculum.podcast_episodes_cache TO authenticated;

GRANT ALL ON core_curriculum.vocabulary_categories TO service_role;
GRANT ALL ON core_curriculum.vocabulary_words TO service_role;
GRANT ALL ON core_curriculum.dictionary_cache TO service_role;
GRANT ALL ON core_curriculum.podcasts TO service_role;
GRANT ALL ON core_curriculum.podcast_episodes_cache TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON core_learning.vocabulary_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON core_learning.vocabulary_daily_sentences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON core_learning.podcast_progress TO authenticated;

GRANT ALL ON core_learning.vocabulary_progress TO service_role;
GRANT ALL ON core_learning.vocabulary_daily_sentences TO service_role;
GRANT ALL ON core_learning.podcast_progress TO service_role;

-- 10. Enable RLS on all 8 tables
ALTER TABLE core_curriculum.vocabulary_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_curriculum.vocabulary_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_curriculum.dictionary_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_curriculum.podcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_curriculum.podcast_episodes_cache ENABLE ROW LEVEL SECURITY;

ALTER TABLE core_learning.vocabulary_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_learning.vocabulary_daily_sentences ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_learning.podcast_progress ENABLE ROW LEVEL SECURITY;

-- 11. RLS Policies: core_curriculum (read authenticated, write admin)
DROP POLICY IF EXISTS vocab_categories_read ON core_curriculum.vocabulary_categories;
CREATE POLICY vocab_categories_read ON core_curriculum.vocabulary_categories
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS vocab_categories_admin ON core_curriculum.vocabulary_categories;
CREATE POLICY vocab_categories_admin ON core_curriculum.vocabulary_categories
  FOR ALL TO authenticated USING (core_identity.is_admin()) WITH CHECK (core_identity.is_admin());

DROP POLICY IF EXISTS vocab_words_read ON core_curriculum.vocabulary_words;
CREATE POLICY vocab_words_read ON core_curriculum.vocabulary_words
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS vocab_words_admin ON core_curriculum.vocabulary_words;
CREATE POLICY vocab_words_admin ON core_curriculum.vocabulary_words
  FOR ALL TO authenticated USING (core_identity.is_admin()) WITH CHECK (core_identity.is_admin());

DROP POLICY IF EXISTS dictionary_cache_read ON core_curriculum.dictionary_cache;
CREATE POLICY dictionary_cache_read ON core_curriculum.dictionary_cache
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS dictionary_cache_admin ON core_curriculum.dictionary_cache;
CREATE POLICY dictionary_cache_admin ON core_curriculum.dictionary_cache
  FOR ALL TO authenticated USING (core_identity.is_admin()) WITH CHECK (core_identity.is_admin());

DROP POLICY IF EXISTS podcasts_read ON core_curriculum.podcasts;
CREATE POLICY podcasts_read ON core_curriculum.podcasts
  FOR SELECT TO authenticated USING (is_active = true OR core_identity.is_admin());
DROP POLICY IF EXISTS podcasts_admin ON core_curriculum.podcasts;
CREATE POLICY podcasts_admin ON core_curriculum.podcasts
  FOR ALL TO authenticated USING (core_identity.is_admin()) WITH CHECK (core_identity.is_admin());

DROP POLICY IF EXISTS podcast_episodes_read ON core_curriculum.podcast_episodes_cache;
CREATE POLICY podcast_episodes_read ON core_curriculum.podcast_episodes_cache
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS podcast_episodes_admin ON core_curriculum.podcast_episodes_cache;
CREATE POLICY podcast_episodes_admin ON core_curriculum.podcast_episodes_cache
  FOR ALL TO authenticated USING (core_identity.is_admin()) WITH CHECK (core_identity.is_admin());

-- 12. RLS Policies: core_learning (own rows or admin)
DROP POLICY IF EXISTS vocab_progress_own ON core_learning.vocabulary_progress;
CREATE POLICY vocab_progress_own ON core_learning.vocabulary_progress
  FOR ALL TO authenticated
  USING (student_id = auth.uid() OR core_identity.is_admin())
  WITH CHECK (student_id = auth.uid() OR core_identity.is_admin());

DROP POLICY IF EXISTS vocab_daily_sentences_own ON core_learning.vocabulary_daily_sentences;
CREATE POLICY vocab_daily_sentences_own ON core_learning.vocabulary_daily_sentences
  FOR ALL TO authenticated
  USING (student_id = auth.uid() OR core_identity.is_admin())
  WITH CHECK (student_id = auth.uid() OR core_identity.is_admin());

DROP POLICY IF EXISTS podcast_progress_own ON core_learning.podcast_progress;
CREATE POLICY podcast_progress_own ON core_learning.podcast_progress
  FOR ALL TO authenticated
  USING (student_id = auth.uid() OR core_identity.is_admin())
  WITH CHECK (student_id = auth.uid() OR core_identity.is_admin());

-- 13. Storage Bucket: tts-cache (public CDN audio cache)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tts-cache',
  'tts-cache',
  true,
  5242880,
  ARRAY['audio/wav', 'audio/mpeg', 'audio/ogg', 'audio/webm']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "tts_cache_public_read" ON storage.objects;
CREATE POLICY "tts_cache_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'tts-cache');
