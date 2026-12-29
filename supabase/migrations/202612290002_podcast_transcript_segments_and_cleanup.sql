ALTER TABLE core_curriculum.podcast_episodes_cache
  ADD COLUMN IF NOT EXISTS transcript_segments JSONB;

GRANT USAGE ON SCHEMA core_curriculum TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA core_curriculum TO service_role;

-- Desativa EnglishClass101 (RSS gratuito contém apenas trailers/vídeos promocionais de assinatura paga)
UPDATE core_curriculum.podcasts
  SET is_active = false
  WHERE slug = 'englishclass101' OR lower(title) = 'englishclass101';

-- Limpa episódios promocionais antigos do EnglishClass101 do cache
DELETE FROM core_curriculum.podcast_episodes_cache
  WHERE podcast_id IN (
    SELECT id FROM core_curriculum.podcasts
    WHERE slug = 'englishclass101' OR lower(title) = 'englishclass101'
  );

-- Promove os melhores podcasts A1 100% gratuitos para o topo
UPDATE core_curriculum.podcasts SET order_index = 1 WHERE lower(title) LIKE '%bbc learning easy english%';
UPDATE core_curriculum.podcasts SET order_index = 2 WHERE lower(title) LIKE '%voa learning english%';
UPDATE core_curriculum.podcasts SET order_index = 3 WHERE lower(title) LIKE '%words and their stories%';
