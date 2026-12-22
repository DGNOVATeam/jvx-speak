export interface GrammarFormulaPart {
  label: string;
  tone: 'neutral' | 'gold' | 'teal' | 'rose' | 'sky';
}

export interface GrammarExample {
  en: string;
  highlight: string;
  pt: string;
}

export interface GrammarQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanationPt: string;
}

export interface GrammarPillar {
  id: string;
  order: number;
  cefr: 'A1' | 'A2' | 'B1' | 'B2';
  title: string;
  subtitle: string;
  formulaParts: GrammarFormulaPart[];
  summaryPt: string;
  brTrap: {
    wrong: string;
    right: string;
    whyPt: string;
  };
  examples: GrammarExample[];
  quiz: GrammarQuizItem[];
  tutorTopic: string;
  linkToVerbs?: boolean;
}

export const GRAMMAR_PILLARS: GrammarPillar[] = [
  {
    id: 'to-be-vs-do',
    order: 1,
    cefr: 'A1',
    title: 'To Be vs. Verbos de Ação',
    subtitle: 'Quando usar am/is/are e quando usar do/does',
    formulaParts: [
      { label: 'Ser / Estar', tone: 'gold' },
      { label: 'am · is · are', tone: 'rose' },
      { label: 'vs.', tone: 'neutral' },
      { label: 'Ação', tone: 'teal' },
      { label: 'do · does', tone: 'sky' },
    ],
    summaryPt:
      'Nunca misture "to be" com verbo de ação no presente simples. Use am/is/are para estado, profissão ou localização, e do/does para perguntar ou negar ações (work, live, like).',
    brTrap: {
      wrong: 'I am work in São Paulo.',
      right: 'I work in São Paulo.',
      whyPt: 'Em inglês, "work" já é o verbo principal — não coloque "am" antes dele.',
    },
    examples: [
      { en: 'I am ready for the meeting.', highlight: 'am', pt: 'Estou pronto para a reunião.' },
      { en: 'Do you work from home?', highlight: 'Do', pt: 'Você trabalha de casa?' },
      { en: 'She does not live here anymore.', highlight: 'does not', pt: 'Ela não mora mais aqui.' },
    ],
    quiz: [
      {
        question: 'Qual frase está correta?',
        options: ['Are you work here?', 'Do you work here?', 'You are work here?'],
        correctIndex: 1,
        explanationPt: '"Work" é ação — usamos o auxiliar "Do" para perguntar.',
      },
      {
        question: 'Complete: "_____ she a project manager?"',
        options: ['Do', 'Does', 'Is'],
        correctIndex: 2,
        explanationPt: 'Profissão = verbo "to be" (Is she...?).',
      },
    ],
    tutorTopic: 'Practicing To Be (am/is/are) vs Do/Does in introductions and work routines',
  },
  {
    id: 'six-essential-tenses',
    order: 2,
    cefr: 'A1',
    title: 'Os 6 Tempos Essenciais (80% da Fala)',
    subtitle: 'O núcleo que resolve a maior parte das conversas',
    formulaParts: [
      { label: 'Presente', tone: 'teal' },
      { label: 'Agora (-ing)', tone: 'sky' },
      { label: 'Passado', tone: 'rose' },
      { label: 'Going to / Will', tone: 'gold' },
      { label: 'Would', tone: 'neutral' },
    ],
    summaryPt:
      'Antes de decorar 13 tempos, domine 6: Simple Present (rotina), Present Continuous (agora), Simple Past (ontem), Going to (plano), Will (decisão na hora) e Would (hipótese/educação).',
    brTrap: {
      wrong: 'Tomorrow I go to the office.',
      right: "Tomorrow I'm going to the office / I will go.",
      whyPt: 'Em inglês, quase sempre marcamos o futuro com going to, will ou continuous.',
    },
    examples: [
      { en: 'I work early every morning.', highlight: 'work', pt: 'Eu trabalho cedo toda manhã.' },
      { en: 'I arrived late yesterday.', highlight: 'arrived', pt: 'Eu cheguei tarde ontem.' },
      { en: 'I would like a quick coffee.', highlight: 'would like', pt: 'Eu gostaria de um café rápido.' },
    ],
    quiz: [
      {
        question: 'Para uma decisão tomada agora ("Eu atendo o telefone!"), usamos:',
        options: ['I answered the phone.', "I'll answer the phone.", 'I answer the phone.'],
        correctIndex: 1,
        explanationPt: 'Decisão espontânea no momento da fala usa "will" (\'ll).',
      },
      {
        question: 'Para um plano já combinado para amanhã:',
        options: ['I am going to travel.', 'I travel yesterday.', 'I would travel.'],
        correctIndex: 0,
        explanationPt: '"Going to" expressa plano/intenção já definida.',
      },
    ],
    tutorTopic: 'Switching between the 6 essential English tenses in everyday conversation',
    linkToVerbs: true,
  },
  {
    id: 'questions-negatives-aux',
    order: 3,
    cefr: 'A1',
    title: 'Perguntas & Negativas (Do / Does / Did)',
    subtitle: 'A regra de ouro do verbo que volta para a forma base',
    formulaParts: [
      { label: 'Auxiliar', tone: 'rose' },
      { label: 'do / does / did', tone: 'gold' },
      { label: '+', tone: 'neutral' },
      { label: 'Sujeito', tone: 'sky' },
      { label: '+', tone: 'neutral' },
      { label: 'Verbo base', tone: 'teal' },
    ],
    summaryPt:
      'Quando "does" ou "did" entram na frase, eles já carregam o tempo verbal. O verbo principal volta sempre para a forma simples (sem -s e sem -ed).',
    brTrap: {
      wrong: 'Did you went to the meeting?',
      right: 'Did you go to the meeting?',
      whyPt: 'O "Did" já indica passado; "went" deixa o passado duplicado.',
    },
    examples: [
      { en: 'Did you see my email?', highlight: 'Did you see', pt: 'Você viu meu e-mail?' },
      { en: "He didn't call me back.", highlight: "didn't call", pt: 'Ele não me retornou.' },
      { en: 'Does she need help today?', highlight: 'Does she need', pt: 'Ela precisa de ajuda hoje?' },
    ],
    quiz: [
      {
        question: 'Complete: "She didn\'t _____ the report."',
        options: ['sent', 'sends', 'send'],
        correctIndex: 2,
        explanationPt: 'Com "didn\'t", o verbo volta para a forma base: "send".',
      },
      {
        question: 'Qual pergunta está correta?',
        options: ['Does he works here?', 'Does he work here?', 'He does work here?'],
        correctIndex: 1,
        explanationPt: 'Com "Does", não se adiciona -s no verbo principal.',
      },
    ],
    tutorTopic: 'Asking and answering questions using do, does, and did naturally',
  },
  {
    id: 'wh-questions',
    order: 4,
    cefr: 'A1',
    title: 'Palavras de Pergunta (WH-Questions)',
    subtitle: 'What, Where, When, Why, Who, How much & How long',
    formulaParts: [
      { label: 'WH-Word', tone: 'gold' },
      { label: '+', tone: 'neutral' },
      { label: 'do / did / is', tone: 'rose' },
      { label: '+', tone: 'neutral' },
      { label: 'Sujeito + Verbo', tone: 'teal' },
    ],
    summaryPt:
      'Coloque a palavra WH sempre no início e mantenha a ordem de pergunta logo depois. Diferencie "How much" (preço/incontável), "How many" (quantidade) e "How long" (duração).',
    brTrap: {
      wrong: 'Where you live?',
      right: 'Where do you live?',
      whyPt: 'Faltou o auxiliar "do" obrigatório entre "Where" e "you".',
    },
    examples: [
      { en: 'How long does the flight take?', highlight: 'How long', pt: 'Quanto tempo leva o voo?' },
      { en: 'Where did you learn English?', highlight: 'Where did', pt: 'Onde você aprendeu inglês?' },
      { en: 'What time is our call?', highlight: 'What time', pt: 'Que horas é nossa ligação?' },
    ],
    quiz: [
      {
        question: 'Para perguntar a duração de uma reunião, usamos:',
        options: ['How many', 'How long', 'How much'],
        correctIndex: 1,
        explanationPt: '"How long" pergunta duração/tempo.',
      },
      {
        question: 'Qual frase está correta?',
        options: ['When the event starts?', 'When does the event start?', 'When starts the event?'],
        correctIndex: 1,
        explanationPt: 'Use "does" para "the event" e mantenha "start" na base.',
      },
    ],
    tutorTopic: 'Making natural WH-questions in travel and business networking',
  },
  {
    id: 'in-on-at',
    order: 5,
    cefr: 'A1',
    title: 'Preposições IN / ON / AT',
    subtitle: 'A pirâmide visual de tempo e lugar',
    formulaParts: [
      { label: 'IN (grande/mês/ano)', tone: 'sky' },
      { label: 'ON (dia/superfície)', tone: 'teal' },
      { label: 'AT (hora/ponto exato)', tone: 'gold' },
    ],
    summaryPt:
      'Pense de fora para dentro: IN para períodos longos e cidades (in 2026, in June, in Brazil); ON para dias da semana, datas e telas (on Monday, on the phone); AT para horas exatas e locais pontuais (at 9 AM, at work).',
    brTrap: {
      wrong: 'The meeting is in Monday at the morning.',
      right: 'The meeting is on Monday in the morning.',
      whyPt: 'Dias levam "on" e partes do dia levam "in" (exceto "at night").',
    },
    examples: [
      { en: 'Let us talk on Friday at 10 AM.', highlight: 'on Friday at 10 AM', pt: 'Vamos conversar na sexta às 10h.' },
      { en: 'She works in Madrid.', highlight: 'in', pt: 'Ela trabalha em Madri.' },
      { en: 'I am at the airport right now.', highlight: 'at', pt: 'Estou no aeroporto agora mesmo.' },
    ],
    quiz: [
      {
        question: 'Complete: "Our launch is _____ October."',
        options: ['at', 'on', 'in'],
        correctIndex: 2,
        explanationPt: 'Meses sem dia específico usam "in".',
      },
      {
        question: 'Complete: "See you _____ Tuesday _____ 3 PM."',
        options: ['on / at', 'in / on', 'at / in'],
        correctIndex: 0,
        explanationPt: 'Dia da semana = "on"; horário exato = "at".',
      },
    ],
    tutorTopic: 'Scheduling meetings and giving directions using in, on, and at',
  },
  {
    id: 'pronouns-possession',
    order: 6,
    cefr: 'A2',
    title: 'Pronomes & Posse (I / me / my / mine)',
    subtitle: 'Pare de confundir quem faz, quem recebe e de quem é',
    formulaParts: [
      { label: 'Sujeito (I)', tone: 'sky' },
      { label: 'Objeto (me)', tone: 'rose' },
      { label: 'Antes do nome (my)', tone: 'teal' },
      { label: 'Sozinho (mine)', tone: 'gold' },
    ],
    summaryPt:
      'Use I/he/she/we antes do verbo; me/him/her/us depois do verbo ou preposição; my/your/his/her antes de substantivo; e mine/yours/hers quando o substantivo já ficou implícito.',
    brTrap: {
      wrong: 'Send the file to I. / This book is my.',
      right: 'Send the file to me. / This book is mine.',
      whyPt: 'Depois de "to" vai "me". No final sem substantivo vai "mine".',
    },
    examples: [
      { en: 'Please send me your feedback.', highlight: 'me your', pt: 'Por favor, me envie seu feedback.' },
      { en: 'This laptop is mine, not yours.', highlight: 'mine', pt: 'Este notebook é meu, não seu.' },
      { en: 'They invited us to their office.', highlight: 'us', pt: 'Eles nos convidaram para o escritório deles.' },
    ],
    quiz: [
      {
        question: 'Complete: "Can you call _____ later?"',
        options: ['I', 'me', 'mine'],
        correctIndex: 1,
        explanationPt: 'Depois do verbo "call" usamos o pronome objeto "me".',
      },
      {
        question: 'Complete: "That chair is _____."',
        options: ['my', 'me', 'mine'],
        correctIndex: 2,
        explanationPt: 'Sem substantivo depois, usamos o possessivo "mine".',
      },
    ],
    tutorTopic: 'Using subject, object, and possessive pronouns accurately',
  },
  {
    id: 'modal-verbs',
    order: 7,
    cefr: 'A2',
    title: 'Modais da Conversa (Can, Could, Should, Must, Would)',
    subtitle: 'Educação, conselho, obrigação e pedidos no trabalho',
    formulaParts: [
      { label: 'Sujeito', tone: 'sky' },
      { label: '+', tone: 'neutral' },
      { label: 'Modal', tone: 'gold' },
      { label: '+', tone: 'neutral' },
      { label: 'Verbo base (sem TO)', tone: 'teal' },
    ],
    summaryPt:
      'Modais nunca mudam com he/she e nunca aceitam "to" logo depois. Use can/could para habilidade e pedidos educados, should para conselho, must/have to para obrigação e would para desejos/hipóteses.',
    brTrap: {
      wrong: 'You should to check this.',
      right: 'You should check this.',
      whyPt: 'Nunca coloque "to" depois de can, could, should, must ou would.',
    },
    examples: [
      { en: 'Could you repeat that, please?', highlight: 'Could you repeat', pt: 'Você poderia repetir isso, por favor?' },
      { en: 'We should review the budget today.', highlight: 'should review', pt: 'Deveríamos revisar o orçamento hoje.' },
      { en: 'I must finish this before noon.', highlight: 'must finish', pt: 'Preciso terminar isso antes do meio-dia.' },
    ],
    quiz: [
      {
        question: 'Qual frase é mais educada em uma call?',
        options: ['Send me the link.', 'Could you send me the link?', 'You must to send me the link.'],
        correctIndex: 1,
        explanationPt: '"Could you...?" é natural e educado em inglês profissional.',
      },
      {
        question: 'Complete: "She _____ speak three languages."',
        options: ['cans', 'can to', 'can'],
        correctIndex: 2,
        explanationPt: 'Modais nunca recebem -s nem "to".',
      },
    ],
    tutorTopic: 'Making polite requests and giving advice with modal verbs',
  },
  {
    id: 'past-vs-present-perfect',
    order: 8,
    cefr: 'B1',
    title: 'Simple Past vs. Present Perfect',
    subtitle: 'Did (quando acabou) vs. Have Done (experiência/ligação com agora)',
    formulaParts: [
      { label: 'Quando EXATO no passado', tone: 'rose' },
      { label: 'Simple Past', tone: 'sky' },
      { label: 'vs.', tone: 'neutral' },
      { label: 'Sem data / até hoje', tone: 'teal' },
      { label: 'have + Particípio', tone: 'gold' },
    ],
    summaryPt:
      'Se você citar quando aconteceu (yesterday, last week, in 2022), use Simple Past. Se o foco for experiência de vida ou algo que ainda afeta o presente (ever, already, yet, since, for), use Present Perfect.',
    brTrap: {
      wrong: 'I have seen him yesterday.',
      right: 'I saw him yesterday.',
      whyPt: 'Com data fechada ("yesterday"), o inglês exige Simple Past.',
    },
    examples: [
      { en: 'I visited London in 2024.', highlight: 'visited', pt: 'Visitei Londres em 2024.' },
      { en: 'I have lived here for three years.', highlight: 'have lived', pt: 'Moro aqui há três anos.' },
      { en: 'Have you finished the proposal yet?', highlight: 'Have you finished', pt: 'Você já terminou a proposta?' },
    ],
    quiz: [
      {
        question: 'Complete: "I _____ that movie last night."',
        options: ['watched', 'have watched', 'watch'],
        correctIndex: 0,
        explanationPt: '"Last night" é tempo passado encerrado -> Simple Past.',
      },
      {
        question: 'Complete: "She _____ never worked abroad."',
        options: ['did', 'has', 'was'],
        correctIndex: 1,
        explanationPt: 'Experiência de vida ("never") usa Present Perfect: "has never worked".',
      },
    ],
    tutorTopic: 'Sharing life experiences and past events using Simple Past vs Present Perfect',
    linkToVerbs: true,
  },
  {
    id: 'comparatives-superlatives',
    order: 9,
    cefr: 'A2',
    title: 'Comparativos & Superlativos',
    subtitle: 'Comparar opções com -er/more e destacar com -est/most',
    formulaParts: [
      { label: 'Curto: +er / the +est', tone: 'teal' },
      { label: 'Longo: more / the most', tone: 'gold' },
      { label: 'Irregulares: better / best', tone: 'rose' },
    ],
    summaryPt:
      'Adjetivos curtos (fast, cheap) ganham -er / the -est. Adjetivos longos (expensive, efficient) usam more / the most. Lembre dos irregulares: good → better → best e bad → worse → worst.',
    brTrap: {
      wrong: 'This option is more fast than the other.',
      right: 'This option is faster than the other.',
      whyPt: 'Nunca combine "more" com adjetivo curto; use "faster".',
    },
    examples: [
      { en: 'This plan is faster and cheaper.', highlight: 'faster and cheaper', pt: 'Este plano é mais rápido e barato.' },
      { en: 'It is more efficient than before.', highlight: 'more efficient', pt: 'É mais eficiente que antes.' },
      { en: 'That was the best presentation.', highlight: 'the best', pt: 'Essa foi a melhor apresentação.' },
    ],
    quiz: [
      {
        question: 'Qual frase está correta?',
        options: ['He is more tall than me.', 'He is taller than me.', 'He is the more tall.'],
        correctIndex: 1,
        explanationPt: '"Tall" é curto -> "taller than".',
      },
      {
        question: 'Superlativo de "good":',
        options: ['the goodest', 'the more good', 'the best'],
        correctIndex: 2,
        explanationPt: '"Good" é irregular: better (comp.) / the best (sup.).',
      },
    ],
    tutorTopic: 'Comparing products, cities, and business options naturally',
  },
  {
    id: 'quantifiers',
    order: 10,
    cefr: 'A2',
    title: 'Much, Many, A lot of, Some & Any',
    subtitle: 'Contáveis vs. incontáveis sem errar em reuniões ou viagens',
    formulaParts: [
      { label: 'Many (contáveis)', tone: 'teal' },
      { label: 'Much (incontáveis)', tone: 'sky' },
      { label: 'A lot of (ambos)', tone: 'gold' },
    ],
    summaryPt:
      'Use "many" para itens que você conta (emails, clients, days) e "much" para massa/conceitos (time, money, water, information). Na dúvida em frases afirmativas, "a lot of" serve para tudo!',
    brTrap: {
      wrong: 'I have many informations for you.',
      right: 'I have a lot of information for you.',
      whyPt: '"Information" é incontável em inglês (sem "s" e sem "many").',
    },
    examples: [
      { en: 'How many clients are coming?', highlight: 'How many', pt: 'Quantos clientes vêm?' },
      { en: "We don't have much time left.", highlight: 'much time', pt: 'Não temos muito tempo sobrando.' },
      { en: 'Do you have any questions?', highlight: 'any', pt: 'Você tem alguma pergunta?' },
    ],
    quiz: [
      {
        question: 'Complete: "How _____ money do we need?"',
        options: ['many', 'much', 'a'],
        correctIndex: 1,
        explanationPt: '"Money" é incontável em inglês -> "How much".',
      },
      {
        question: 'Para perguntar "Você tem alguma dúvida?", prefira:',
        options: ['any questions', 'much questions', 'some money'],
        correctIndex: 0,
        explanationPt: 'Em perguntas neutras, usamos "any".',
      },
    ],
    tutorTopic: 'Using much, many, a lot of, some, and any in work and travel scenarios',
  },
  {
    id: 'conditionals',
    order: 11,
    cefr: 'B1',
    title: 'Condicionais na Prática (If)',
    subtitle: 'Negociação, planos e hipóteses (Zero, 1ª e 2ª)',
    formulaParts: [
      { label: 'If + Present', tone: 'teal' },
      { label: '→ will (real)', tone: 'gold' },
      { label: '|', tone: 'neutral' },
      { label: 'If + Past', tone: 'sky' },
      { label: '→ would (hipótese)', tone: 'rose' },
    ],
    summaryPt:
      'Para situações reais/futuras (1ª condicional): "If + presente, will". Para cenários imaginários/hipotéticos (2ª condicional): "If + passado, would".',
    brTrap: {
      wrong: 'If I will have time, I will call you.',
      right: 'If I have time, I will call you.',
      whyPt: 'Nunca use "will" logo depois de "if" na primeira condicional.',
    },
    examples: [
      { en: 'If we launch now, we will grow faster.', highlight: 'launch', pt: 'Se lançarmos agora, cresceremos mais rápido.' },
      { en: 'If I had more time, I would study more.', highlight: 'had', pt: 'Se eu tivesse mais tempo, estudaria mais.' },
      { en: 'If you heat ice, it melts.', highlight: 'melts', pt: 'Se você aquecer gelo, ele derrete.' },
    ],
    quiz: [
      {
        question: 'Complete: "If it rains tomorrow, we _____ stay home."',
        options: ['will', 'would', 'did'],
        correctIndex: 0,
        explanationPt: 'Situação real futura: If + present -> will.',
      },
      {
        question: 'Complete: "If I _____ you, I would accept the offer."',
        options: ['am', 'were', 'will be'],
        correctIndex: 1,
        explanationPt: 'Hipótese irreal usa "If I were you, I would...".',
      },
    ],
    tutorTopic: 'Negotiating deals and imagining scenarios with First and Second Conditionals',
  },
  {
    id: 'passive-and-phrasal',
    order: 12,
    cefr: 'B2',
    title: 'Voz Passiva & Phrasal Verbs',
    subtitle: 'Soar mais executivo e entender nativos com facilidade',
    formulaParts: [
      { label: 'Objeto', tone: 'sky' },
      { label: '+', tone: 'neutral' },
      { label: 'be (tempo)', tone: 'gold' },
      { label: '+', tone: 'neutral' },
      { label: 'Particípio', tone: 'rose' },
    ],
    summaryPt:
      'A voz passiva destaca o resultado em vez de quem fez (comum em e-mails e reuniões: "The report was sent"). Já os phrasal verbs (figure out, set up, call off) são o segredo do inglês natural.',
    brTrap: {
      wrong: 'The email was send yesterday.',
      right: 'The email was sent yesterday.',
      whyPt: 'Na voz passiva, o verbo principal fica sempre no particípio (3ª coluna).',
    },
    examples: [
      { en: 'The contract was signed this morning.', highlight: 'was signed', pt: 'O contrato foi assinado hoje de manhã.' },
      { en: 'We need to figure out this bug.', highlight: 'figure out', pt: 'Precisamos descobrir/resolver este erro.' },
      { en: 'The call has been rescheduled.', highlight: 'has been rescheduled', pt: 'A ligação foi remarcada.' },
    ],
    quiz: [
      {
        question: 'Complete: "The project was _____ on time."',
        options: ['finish', 'finished', 'finishing'],
        correctIndex: 1,
        explanationPt: 'Passiva = be + particípio ("was finished").',
      },
      {
        question: 'O phrasal verb "call off" significa:',
        options: ['cancelar', 'ligar depois', 'adiantar'],
        correctIndex: 0,
        explanationPt: '"Call off a meeting" = cancelar uma reunião.',
      },
    ],
    tutorTopic: 'Using passive voice and executive phrasal verbs in business updates',
    linkToVerbs: true,
  },
];
