import type { VocabStatus } from './srs';

export interface VocabCategory {
  id: string;
  order_index: number;
  slug: string;
  title: string;
  description: string;
  icon_name: string;
  source_origin: 'pdf_core' | 'oxford_longman_expansion';
  cefr_range: string;
}

export interface VocabWord {
  id: string;
  category_id: string;
  word: string;
  normalized_word: string;
  part_of_speech: string;
  cefr_level: string;
  frequency_rank: number;
  ipa: string;
  translation_pt: string;
  secondary_meanings_pt: string;
  example_en: string;
  example_pt: string;
  business_example_en: string;
  business_example_pt: string;
  is_enriched: boolean;
}

export interface VocabProgressRow {
  word_id: string;
  status: VocabStatus;
  due_at: string;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  listening_hits: number;
  speaking_hits: number;
  context_hits: number;
  last_reviewed_at: string | null;
}

export interface DailySentenceRow {
  id: string;
  target_words: string[];
  student_sentence: string;
  ai_score: number;
  ai_feedback_pt: string;
  corrected_sentence: string;
  created_at: string;
}

export interface SentenceEvaluation {
  score_0_100: number;
  used_words: string[];
  missing_words: string[];
  feedback_pt: string;
  corrected_sentence: string;
  natural_upgrade_en: string;
}
