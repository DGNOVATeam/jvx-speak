// Gera o dataset definitivo: 25 categorias + EXATAMENTE 2.000 palavras únicas limpas
import fs from 'node:fs';
import { PART1_CATEGORIES } from './vocab_data_part1.mjs';
import { PART2_CATEGORIES } from './vocab_data_part2.mjs';

// 100 palavras extras reais de altíssima frequência (Oxford 3000 / Longman 3000 / AWL)
// para substituir chaves com "_" e fechar EXATAMENTE 2.000 palavras únicas e limpas.
const EXTRA_WORDS_BY_CAT = {
  2: `
adapt|verb|B2|adaptar
adjust|verb|B2|ajustar
advise|verb|B1|aconselhar
announce|verb|B1|anunciar
apologize|verb|B1|pedir desculpas
arrange|verb|A2|organizar, combinar
arrive|verb|A1|chegar
attend|verb|B1|comparecer, participar
avoid|verb|B1|evitar
borrow|verb|A2|pegar emprestado
celebrate|verb|A2|comemorar
deliver|verb|B1|entregar
earn|verb|A2|ganhar (salário)
encourage|verb|B1|incentivar
explore|verb|B1|explorar
gather|verb|B2|reunir
handle|verb|B2|lidar com
hire|verb|B1|contratar
invite|verb|A1|convidar
lend|verb|A2|emprestar
manage|verb|A2|gerenciar, conseguir
notice_verb|SKIP|A1|skip
`,
  3: `
assume_ok|SKIP|A1|skip
admire|verb|B1|admirar
approve|verb|B2|aprovar
disturb|verb|B2|perturbar
expect_ok|SKIP|A1|skip
forgive|verb|B1|perdoar
intend|verb|B2|pretender
remind|verb|B1|lembrar alguém
respect_verb|SKIP|A1|skip
sense|verb|B2|sentir, intuir
`,
  4: `
active|adj|A2|ativo
accurate_ok|SKIP|A1|skip
adequate_ok|SKIP|A1|skip
amazing|adj|A1|incrível
appropriate|adj|B2|apropriado
aware|adj|B1|ciente
careful|adj|A2|cuidadoso
comfortable|adj|A2|confortável
convenient|adj|B1|conveniente
curious_ok|SKIP|A1|skip
essential|adj|B1|essencial
familiar|adj|B1|familiar
flexible|adj|B2|flexível
gentle|adj|B2|gentil, suave
independent|adj|B1|independente
lucky|adj|A2|sortudo
massive|adj|B2|enorme, massivo
ordinary|adj|B1|comum, ordinário
pleasant|adj|B1|agradável
practical|adj|B1|prático
reliable|adj|B2|confiável
responsible|adj|B1|responsável
sharp|adj|B1|afiado, perspicaz
smooth|adj|B1|suave, liso
solid|adj|B1|sólido
strict|adj|B2|rigoroso
suitable|adj|B1|adequado
tough|adj|B2|difícil, resistente
urgent|adj|B2|urgente
valuable|adj|B1|valioso
`,
  10: `
cough_noun|SKIP|A1|skip
checkup|noun|B2|exame de rotina
injury_ok|SKIP|A1|skip
nutrition|noun|B2|nutrição
prescription|noun|B2|receita médica
stamina|noun|C1|resistência física
therapy|noun|B2|terapia
vitamin|noun|B1|vitamina
`,
  12: `
complaint|noun|B1|reclamação
dialogue|noun|B1|diálogo
headline|noun|B2|manchete
hint|noun|B2|dica, pista
idiom|noun|B2|expressão idiomática
inquiry|noun|C1|consulta, investigação
lecture|noun|B1|palestra, aula
memo|noun|B2|memorando
rumor|noun|B2|boato
subtitle|noun|B1|legenda
`,
  13: `
bonus|noun|B2|bônus
deadline_ok|SKIP|A1|skip
internship|noun|B2|estágio
promotion|noun|B1|promoção
scholarship|noun|B2|bolsa de estudos
shift|noun|B1|turno de trabalho
syllabus|noun|C1|ementa do curso
tuition|noun|C1|mensalidade escolar
workload|noun|B2|carga de trabalho
`,
  14: `
adapter|noun|B1|adaptador
charger|noun|A2|carregador
envelope|noun|A2|envelope
headphones|noun|A2|fones de ouvido
keyboard|noun|A2|teclado
laptop|noun|A1|notebook
notebook_ok|SKIP|A1|skip
scissors|noun|A2|tesoura
speaker|noun|A2|alto-falante
toothbrush|noun|A2|escova de dentes
`,
  18: `
analytics|noun|C1|análise de dados
application|noun|B1|aplicativo, inscrição
dashboard|noun|B2|painel de controle
device_ok|SKIP|A1|skip
domain|noun|B2|domínio
firewall|noun|C1|parede de fogo (segurança)
gadget|noun|B2|aparelho eletrônico
plugin|noun|B2|extensão, complemento
robot|noun|A2|robô
scanner|noun|B2|escâner
`,
  20: `
derive|verb|B2|derivar
emerge|verb|B2|emergir, surgir
enforce|verb|C1|fazer cumprir
enhance|verb|B2|aprimorar
ensure|verb|B2|garantir
establish|verb|B2|estabelecer
expand|verb|B1|expandir
expose|verb|B2|expor
extract|verb|B2|extrair
generate|verb|B2|gerar
grant|verb|B2|conceder, bolsa
imply|verb|B2|implicar, sugerir
incorporate|verb|C1|incorporar
initiate|verb|C1|iniciar
integrate|verb|B2|integrar
maintain|verb|B2|manter
modify|verb|B2|modificar
preserve|verb|B2|preservar
promote|verb|B1|promover
pursue|verb|B2|buscar, seguir
reinforce|verb|C1|reforçar
retain|verb|C1|reter
reveal|verb|B2|revelar
shift_verb|SKIP|A1|skip
submit|verb|B2|enviar, submeter
sustain|verb|C1|sustentar
transform|verb|B2|transformar
trigger|verb|B2|disparar, acionar
undergo|verb|C1|passar por
validate|verb|C1|validar
`,
};

const allCats = [...PART1_CATEGORIES, ...PART2_CATEGORIES];
const seen = new Set();
const words = [];

for (const cat of allCats) {
  const combinedText = `${cat.entries}\n${EXTRA_WORDS_BY_CAT[cat.order_index] ?? ''}`;
  const lines = combinedText.trim().split('\n').map((s) => s.trim()).filter(Boolean);
  for (const line of lines) {
    const parts = line.split('|');
    if (parts.length < 4) continue;
    const rawWord = parts[0].trim();
    const pos = parts[1].trim();
    const cefr = parts[2].trim();
    const translationPt = parts.slice(3).join('|').trim();
    if (pos === 'SKIP' || rawWord.includes('_')) continue;
    const norm = rawWord.toLowerCase().trim();
    if (!norm || seen.has(norm) || !translationPt) continue;
    seen.add(norm);
    words.push({
      category_order: cat.order_index,
      word: rawWord,
      normalized_word: norm,
      part_of_speech: pos,
      cefr_level: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(cefr) ? cefr : 'B1',
      translation_pt: translationPt,
    });
  }
}

console.log('Total clean unique before cap:', words.length);
if (words.length < 2000) {
  throw new Error(`Expected >= 2000 unique clean words, got ${words.length}`);
}

const finalWords = words.slice(0, 2000).map((w, idx) => ({ ...w, frequency_rank: idx + 1 }));

function sqlStr(v) {
  return "'" + String(v ?? '').replace(/'/g, "''") + "'";
}

// SQL Categories
const catValues = allCats.map(
  (c) => `(${c.order_index}, ${sqlStr(c.slug)}, ${sqlStr(c.title)}, ${sqlStr(c.description)}, ${sqlStr(c.icon_name)}, ${sqlStr(c.source_origin)}, ${sqlStr(c.cefr_range)})`
);
const catSql = `INSERT INTO core_curriculum.vocabulary_categories (order_index, slug, title, description, icon_name, source_origin, cefr_range)
VALUES
${catValues.join(',\n')}
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  icon_name = EXCLUDED.icon_name,
  source_origin = EXCLUDED.source_origin,
  cefr_range = EXCLUDED.cefr_range;`;

fs.writeFileSync('scripts/seed_vocab_cats.sql', catSql);

// SQL Words in chunks of 500
const chunkSize = 500;
for (let i = 0; i < finalWords.length; i += chunkSize) {
  const chunk = finalWords.slice(i, i + chunkSize);
  const rows = chunk.map(
    (w) =>
      `((SELECT id FROM core_curriculum.vocabulary_categories WHERE order_index = ${w.category_order}), ${sqlStr(w.word)}, ${sqlStr(w.normalized_word)}, ${sqlStr(w.part_of_speech)}, ${sqlStr(w.cefr_level)}, ${w.frequency_rank}, ${sqlStr(w.translation_pt)})`
  );
  const sql = `INSERT INTO core_curriculum.vocabulary_words (category_id, word, normalized_word, part_of_speech, cefr_level, frequency_rank, translation_pt)
VALUES
${rows.join(',\n')}
ON CONFLICT (normalized_word) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  word = EXCLUDED.word,
  part_of_speech = EXCLUDED.part_of_speech,
  cefr_level = EXCLUDED.cefr_level,
  frequency_rank = EXCLUDED.frequency_rank,
  translation_pt = EXCLUDED.translation_pt;`;
  fs.writeFileSync(`scripts/seed_vocab_words_${Math.floor(i / chunkSize) + 1}.sql`, sql);
}

// Save JSON summary
fs.writeFileSync('scripts/vocab_2000_summary.json', JSON.stringify({ categories: allCats.length, words: finalWords.length }, null, 2));
console.log(`Generated SQL seeds: 25 categories + ${finalWords.length} unique clean words!`);
