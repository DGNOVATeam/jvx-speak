import type { LessonPedagogy } from './lessonPedagogy';

export interface LessonPedagogyEntry {
  slug: string;
  exactTitle: string;
  keywords: string[];
  data: LessonPedagogy;
}

/**
 * Catálogo pedagógico exclusivo para cada uma das 10 lições publicadas de Inglês (CEFR).
 * Cada entrada entrega vocabulário rápido, glossário temático e 2 regras gramaticais
 * diretamente alinhadas aos chunks da lição no banco.
 */
export const ENGLISH_LESSON_PEDAGOGY: LessonPedagogyEntry[] = [
  {
    slug: 'en-primeiro-contato',
    exactTitle: 'primeiro contato profissional',
    keywords: ['contato', 'apresent'],
    data: {
      quickWords: [
        { en: 'founder', pt: 'fundador(a)' },
        { en: 'CEO', pt: 'diretor(a) executivo(a)' },
        { en: 'software', pt: 'software' },
        { en: 'business owner', pt: 'empresário(a)' },
        { en: 'pleased to meet you', pt: 'prazer em conhecê-lo(a)' },
        { en: 'colleague', pt: 'colega' },
        { en: 'introduce', pt: 'apresentar' },
      ],
      glossary: [
        {
          category: 'Apresentações & Networking',
          items: [
            { term: 'Nice to meet you', pt: 'Prazer em conhecê-lo(a)', example: 'Hi, I am Valter. Nice to meet you!' },
            { term: 'What do you do?', pt: 'O que você faz? / Qual sua profissão?', example: 'Nice to meet you! What do you do?' },
            { term: 'Let me introduce myself', pt: 'Deixe-me me apresentar' },
            { term: 'Let’s keep in touch', pt: 'Vamos manter contato' },
          ],
        },
        {
          category: 'Cargos & Áreas de Negócio',
          items: [
            { term: 'founder / CEO', pt: 'fundador(a) / diretor(a) executivo(a)', example: 'I am the founder of a tech startup.' },
            { term: 'business owner', pt: 'empresário(a)' },
            { term: 'sales / marketing', pt: 'vendas / marketing' },
            { term: 'software / technology', pt: 'software / tecnologia' },
            { term: 'colleague / partner', pt: 'colega / sócio(a)' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Use "a / an" antes da profissão',
          explanation:
            'Em inglês, diferente do português, você sempre precisa colocar "a" (antes de som de consoante) ou "an" (antes de som de vogal) antes da profissão ou cargo.',
          dontSay: 'I am manager. / I am engineer.',
          sayInstead: 'I am a manager. / I am an engineer.',
          audioExample: 'I am a founder and I work with software.',
        },
        {
          title: 'Perguntando a profissão com "What do you do?"',
          explanation:
            'Nativos raramente perguntam "What is your profession?". A forma natural no dia a dia e em eventos é "What do you do?".',
          dontSay: 'What is your work?',
          sayInstead: 'What do you do?',
          audioExample: 'Nice to meet you! What do you do?',
        },
      ],
    },
  },
  {
    slug: 'en-empresa-cidade',
    exactTitle: 'falando da sua empresa e cidade',
    keywords: ['empresa', 'cidade'],
    data: {
      quickWords: [
        { en: 'headquarters', pt: 'sede da empresa' },
        { en: 'based in', pt: 'localizado(a) em' },
        { en: 'clients', pt: 'clientes' },
        { en: 'services', pt: 'serviços' },
        { en: 'remote team', pt: 'equipe remota' },
        { en: 'hometown', pt: 'cidade natal' },
        { en: 'international', pt: 'internacional' },
      ],
      glossary: [
        {
          category: 'Origem & Localização da Empresa',
          items: [
            { term: 'My company is based in...', pt: 'Minha empresa fica sediada em...', example: 'My company is based in Brazil.' },
            { term: 'Where are you from?', pt: 'De onde você é?', example: 'Where are you from originally?' },
            { term: 'headquarters (HQ)', pt: 'matriz / sede' },
            { term: 'branch / office', pt: 'filial / escritório' },
          ],
        },
        {
          category: 'O Que Sua Empresa Faz',
          items: [
            { term: 'We help clients with...', pt: 'Nós ajudamos clientes com...', example: 'We help clients with software.' },
            { term: 'provide services', pt: 'prestar serviços' },
            { term: 'small / growing company', pt: 'empresa pequena / em crescimento' },
            { term: 'remote team', pt: 'equipe remota' },
            { term: 'international market', pt: 'mercado internacional' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Origem e sede: "be from" vs. "be based in"',
          explanation:
            'Use "be from" para dizer de onde você nasceu ou veio ("I am from Brazil") e "be based in" para dizer onde você ou sua empresa operam hoje.',
          dontSay: 'My company is in base Brazil.',
          sayInstead: 'My company is based in Brazil.',
          audioExample: 'I am from Brazil, and my company is based in Joinville.',
        },
        {
          title: 'Verbo "help" + pessoa + "with" (ou verbo sem "to")',
          explanation:
            'Use "help + someone + with + substantivo" para serviços/temas. Quando vier outro verbo em seguida, em inglês natural não precisa de "to".',
          dontSay: 'We help clients for software.',
          sayInstead: 'We help clients with software.',
          audioExample: 'We help clients with digital tools and grow faster.',
        },
      ],
    },
  },
  {
    slug: 'en-rotina-trabalho',
    exactTitle: 'minha rotina de trabalho',
    keywords: ['rotina'],
    data: {
      quickWords: [
        { en: 'start work', pt: 'começar a trabalhar' },
        { en: 'check emails', pt: 'checar e-mails' },
        { en: 'in the morning', pt: 'de manhã' },
        { en: 'in the afternoon', pt: 'à tarde' },
        { en: 'usually', pt: 'geralmente' },
        { en: 'every day', pt: 'todos os dias' },
        { en: 'break', pt: 'pausa / intervalo' },
      ],
      glossary: [
        {
          category: 'Frequência & Períodos do Dia',
          items: [
            { term: 'usually / always / never', pt: 'geralmente / sempre / nunca', example: 'I usually start work at 8 a.m.' },
            { term: 'every day / every morning', pt: 'todos os dias / toda manhã', example: 'I check my emails every day.' },
            { term: 'in the morning / afternoon', pt: 'de manhã / à tarde', example: 'In the morning, I have meetings.' },
            { term: 'at noon / at midnight', pt: 'ao meio-dia / à meia-noite' },
          ],
        },
        {
          category: 'Hábitos da Jornada de Trabalho',
          items: [
            { term: 'start work', pt: 'iniciar o expediente' },
            { term: 'check my emails', pt: 'verificar meus e-mails' },
            { term: 'have a meeting', pt: 'ter uma reunião' },
            { term: 'take a coffee break', pt: 'fazer uma pausa para o café' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Posição do advérbio de frequência (usually, always, never)',
          explanation:
            'Palavras como "usually", "always" e "never" ficam sempre ANTES do verbo de ação principal (e depois de am/is/are).',
          dontSay: 'I start usually work at 8.',
          sayInstead: 'I usually start work at 8.',
          audioExample: 'I usually start work at 8 a.m.',
        },
        {
          title: 'Preposições de tempo: AT (hora) vs. IN (período)',
          explanation:
            'Use "AT" para horários exatos (at 8 a.m., at noon) e "IN" para partes do dia (in the morning, in the afternoon).',
          dontSay: 'I work in 8 a.m. / on the morning.',
          sayInstead: 'I work at 8 a.m. in the morning.',
          audioExample: 'In the morning, I have meetings at 9 a.m.',
        },
      ],
    },
  },
  {
    slug: 'en-agenda-semanal',
    exactTitle: 'agenda semanal e compromissos',
    keywords: ['agenda', 'semanal', 'compromisso'],
    data: {
      quickWords: [
        { en: 'on Mondays', pt: 'às segundas-feiras' },
        { en: 'schedule', pt: 'agenda / cronograma' },
        { en: 'appointment', pt: 'compromisso marcado' },
        { en: 'review goals', pt: 'revisar metas' },
        { en: 'finish work', pt: 'terminar o expediente' },
        { en: 'at night', pt: 'à noite' },
        { en: 'weekend', pt: 'fim de semana' },
      ],
      glossary: [
        {
          category: 'Dias da Semana & Hábitos',
          items: [
            { term: 'on Mondays / on Fridays', pt: 'às segundas / às sextas (rotina)', example: 'On Mondays, I review the goals.' },
            { term: 'on Wednesday afternoon', pt: 'na quarta-feira à tarde' },
            { term: 'on the weekend', pt: 'no fim de semana' },
            { term: 'every Monday', pt: 'toda segunda-feira' },
          ],
        },
        {
          category: 'Compromissos & Encerramento do Dia',
          items: [
            { term: 'schedule / calendar', pt: 'agenda / calendário', example: 'Let me check my schedule.' },
            { term: 'appointment', pt: 'compromisso / hora marcada' },
            { term: 'finish work at 6 p.m.', pt: 'terminar o trabalho às 18h', example: 'I finish work at 6 p.m.' },
            { term: 'at night, I study', pt: 'à noite, eu estudo', example: 'At night, I study English.' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Preposição "ON" para dias da semana (e plural para hábito)',
          explanation:
            'Em inglês, dias da semana sempre usam "ON" (nunca "in"). Quando o dia vai no plural ("on Mondays"), significa algo que se repete toda semana.',
          dontSay: 'In Monday I review goals.',
          sayInstead: 'On Mondays, I review the goals.',
          audioExample: 'On Mondays, I review the goals with my team.',
        },
        {
          title: 'Exceção "at night" e uso correto de a.m. / p.m.',
          explanation:
            'Diferente de "in the morning / afternoon", para a noite usa-se "at night" (sem "the"). E nunca misture "p.m." com "at night" na mesma hora.',
          dontSay: 'In the night I study. / At 6 p.m. in the evening.',
          sayInstead: 'At night, I study English. / At 6 p.m.',
          audioExample: 'I finish work at 6 p.m. At night, I study English.',
        },
      ],
    },
  },
  {
    slug: 'en-hotel-reservas',
    exactTitle: 'check-in no hotel e reservas',
    keywords: ['hotel', 'check-in', 'reserva'],
    data: {
      quickWords: [
        { en: 'reservation', pt: 'reserva' },
        { en: 'check-in', pt: 'check-in / entrada' },
        { en: 'room key', pt: 'chave do quarto' },
        { en: 'Wi-Fi password', pt: 'senha do Wi-Fi' },
        { en: 'breakfast', pt: 'café da manhã' },
        { en: 'late check-out', pt: 'saída mais tarde' },
        { en: 'front desk', pt: 'recepção' },
      ],
      glossary: [
        {
          category: 'Recepção & Check-in',
          items: [
            { term: 'I have a reservation under...', pt: 'Tenho uma reserva em nome de...', example: 'I have a reservation under Valter.' },
            { term: 'front desk / reception', pt: 'recepção' },
            { term: 'room key / key card', pt: 'chave / cartão do quarto' },
            { term: 'ID / passport', pt: 'documento / passaporte' },
          ],
        },
        {
          category: 'Serviços & Pedidos no Hotel',
          items: [
            { term: 'What time is breakfast?', pt: 'Que horas é o café da manhã?', example: 'What time is breakfast?' },
            { term: 'Wi-Fi password', pt: 'senha do Wi-Fi', example: 'Could I have the Wi-Fi password?' },
            { term: 'breakfast included', pt: 'café da manhã incluso' },
            { term: 'late check-out', pt: 'saída após o horário' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Pedidos educados com "Could I have...?"',
          explanation:
            'Em hotéis e viagens, evite pedidos diretos como "Give me". Use "Could I have + item, please?" para soar natural e educado.',
          dontSay: 'Give me the Wi-Fi password.',
          sayInstead: 'Could I have the Wi-Fi password, please?',
          audioExample: 'Could I have the Wi-Fi password, please?',
        },
        {
          title: '"Reservation under + nome" e "What time is...?"',
          explanation:
            'Para dizer em nome de quem está a reserva, use a preposição "under". Para saber o horário de um evento ou serviço, pergunte "What time is...?".',
          dontSay: 'Reservation in name of Silva. / Which hour is breakfast?',
          sayInstead: 'I have a reservation under Silva. / What time is breakfast?',
          audioExample: 'I have a reservation under Silva. What time is breakfast?',
        },
      ],
    },
  },
  {
    slug: 'en-aeroporto-transporte',
    exactTitle: 'no aeroporto e transporte',
    keywords: ['aeroporto', 'transporte'],
    data: {
      quickWords: [
        { en: 'boarding gate', pt: 'portão de embarque' },
        { en: 'boarding pass', pt: 'cartão de embarque' },
        { en: 'luggage', pt: 'bagagem / malas' },
        { en: 'flight', pt: 'voo' },
        { en: 'city center', pt: 'centro da cidade' },
        { en: 'taxi / rideshare', pt: 'táxi / app de transporte' },
        { en: 'on time', pt: 'no horário' },
      ],
      glossary: [
        {
          category: 'Aeroporto & Embarque',
          items: [
            { term: 'Where is the boarding gate?', pt: 'Onde fica o portão de embarque?', example: 'Where is the boarding gate?' },
            { term: 'boarding pass', pt: 'cartão de embarque', example: 'Here is my boarding pass.' },
            { term: 'luggage / carry-on bag', pt: 'bagagem / mala de mão' },
            { term: 'delayed / on time', pt: 'atrasado / no horário' },
          ],
        },
        {
          category: 'Transporte & Preços',
          items: [
            { term: 'I need to go to the city center', pt: 'Preciso ir para o centro da cidade', example: 'I need to go to the city center.' },
            { term: 'How much does it cost?', pt: 'Quanto custa?', example: 'How much does it cost to get downtown?' },
            { term: 'train station / bus stop', pt: 'estação de trem / ponto de ônibus' },
            { term: 'pickup area', pt: 'área de embarque de carros' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Preços e valores: "How much does it cost?"',
          explanation:
            'Para perguntar o preço de uma corrida, passagem ou serviço no singular, use "How much does it cost?" (ou "How much is it?").',
          dontSay: 'How many costs this taxi?',
          sayInstead: 'How much does it cost?',
          audioExample: 'How much does it cost to go to the city center?',
        },
        {
          title: 'Direções e destino: "need to go to + lugar"',
          explanation:
            'Com o verbo "go" seguido de um destino específico, quase sempre usamos a preposição "to". Não esqueça o "to" entre "need" e "go".',
          dontSay: 'I need go city center.',
          sayInstead: 'I need to go to the city center.',
          audioExample: 'Excuse me, I need to go to the city center.',
        },
      ],
    },
  },
  {
    slug: 'en-prazos-entregas',
    exactTitle: 'alinhando prazos e entregas',
    keywords: ['prazo', 'entrega', 'alinhando'],
    data: {
      quickWords: [
        { en: 'deadline', pt: 'prazo final' },
        { en: 'by Friday', pt: 'até sexta-feira' },
        { en: 'deliverable', pt: 'entregável' },
        { en: 'double-check', pt: 'conferir duas vezes' },
        { en: 'priority', pt: 'prioridade' },
        { en: 'update', pt: 'atualização' },
        { en: 'on track', pt: 'no ritmo esperado' },
      ],
      glossary: [
        {
          category: 'Prazos & Confirmações',
          items: [
            { term: 'Could you send it by Friday?', pt: 'Você poderia enviar até sexta?', example: 'Could you send it by Friday?' },
            { term: 'Let me double-check the deadline', pt: 'Deixe-me conferir o prazo', example: 'Let me double-check the deadline.' },
            { term: 'end of the day (EOD)', pt: 'final do dia' },
            { term: 'on track / behind schedule', pt: 'no prazo / atrasado' },
          ],
        },
        {
          category: 'Status de Projetos & Entregas',
          items: [
            { term: 'We are working on...', pt: 'Estamos trabalhando em...', example: 'We are working on the new system.' },
            { term: 'deliverable', pt: 'entrega / item final' },
            { term: 'top priority', pt: 'prioridade máxima' },
            { term: 'quick update', pt: 'atualização rápida' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Prazo final: "by" (até no máximo) vs. "until" (duração)',
          explanation:
            'Use "by" para data limite de entrega ("send it by Friday" = até sexta, no máximo). Use "until" quando uma ação continua acontecendo até aquela hora.',
          dontSay: 'Could you send it until Friday?',
          sayInstead: 'Could you send it by Friday?',
          audioExample: 'Could you send the update by Friday afternoon?',
        },
        {
          title: 'Present Continuous para projetos em andamento ("are working")',
          explanation:
            'Quando você está falando de um projeto que acontece neste período atual, use "am/is/are + verbo-ING" (ex.: "We are working on the new system").',
          dontSay: 'We working on the new system.',
          sayInstead: 'We are working on the new system.',
          audioExample: 'We are working on the new system right now.',
        },
      ],
    },
  },
  {
    slug: 'en-esclarecimentos-calls',
    exactTitle: 'pedindo esclarecimentos em calls',
    keywords: ['esclarecimento', 'call'],
    data: {
      quickWords: [
        { en: 'repeat', pt: 'repetir' },
        { en: 'clarify', pt: 'esclarecer' },
        { en: 'slow down', pt: 'falar mais devagar' },
        { en: 'quick call', pt: 'ligação rápida' },
        { en: 'connection', pt: 'conexão' },
        { en: 'screen share', pt: 'compartilhar tela' },
        { en: 'follow up', pt: 'dar retorno depois' },
      ],
      glossary: [
        {
          category: 'Pedindo para Repetir & Entender',
          items: [
            { term: 'Could you repeat that, please?', pt: 'Você poderia repetir isso?', example: 'Could you repeat that, please?' },
            { term: 'What do you mean by...?', pt: 'O que você quer dizer com...?', example: 'What do you mean by that deadline?' },
            { term: 'Could you speak a bit slower?', pt: 'Pode falar um pouco mais devagar?' },
            { term: 'Your audio broke up', pt: 'Seu áudio cortou' },
          ],
        },
        {
          category: 'Chamadas & Próximos Passos',
          items: [
            { term: 'Let’s schedule a quick call', pt: 'Vamos agendar uma call rápida', example: 'Let’s schedule a quick call.' },
            { term: 'share my screen', pt: 'compartilhar minha tela' },
            { term: 'follow up by email', pt: 'dar continuidade por e-mail' },
            { term: 'Are we aligned?', pt: 'Estamos alinhados?' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Esclarecendo termos: "What do you mean by...?"',
          explanation:
            'Em reuniões, quando quiser confirmar exatamente o sentido de uma palavra ou ideia, use "What do you mean by + termo?" — soa profissional e natural.',
          dontSay: 'What you want say with this?',
          sayInstead: 'What do you mean by that?',
          audioExample: 'Sorry, what do you mean by that deadline?',
        },
        {
          title: 'Convites diretos com "Let’s + verbo base" (sem "to")',
          explanation:
            'Depois de "Let’s" (Vamos...), o próximo verbo vai sempre na forma simples, sem "to" e sem "-ing".',
          dontSay: 'Let’s to schedule a quick call.',
          sayInstead: 'Let’s schedule a quick call.',
          audioExample: 'Let’s schedule a quick call tomorrow morning.',
        },
      ],
    },
  },
  {
    slug: 'en-eventos-passados',
    exactTitle: 'o que fizemos ontem e na semana passada',
    keywords: ['passad', 'ontem', 'evento'],
    data: {
      quickWords: [
        { en: 'yesterday', pt: 'ontem' },
        { en: 'last week', pt: 'semana passada' },
        { en: 'launched', pt: 'lançamos / lançou' },
        { en: 'met', pt: 'conheci / encontrei' },
        { en: 'went well', pt: 'correu bem' },
        { en: 'partner', pt: 'parceiro(a)' },
        { en: 'milestone', pt: 'marco / conquista' },
      ],
      glossary: [
        {
          category: 'Marcadores de Passado',
          items: [
            { term: 'yesterday', pt: 'ontem', example: 'Yesterday, I met a new partner.' },
            { term: 'last week / last month', pt: 'semana passada / mês passado', example: 'Last week, we launched the update.' },
            { term: 'two days ago', pt: 'dois dias atrás' },
            { term: 'everything went well', pt: 'tudo correu bem', example: 'Everything went well.' },
          ],
        },
        {
          category: 'Verbos Muito Usados no Passado',
          items: [
            { term: 'launched / worked / finished', pt: 'lançamos / trabalhei / terminei (-ed)' },
            { term: 'met (meet)', pt: 'conheci / encontrei' },
            { term: 'went (go)', pt: 'fui / foi' },
            { term: 'had (have)', pt: 'tive / tivemos' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Passado Simples: regulares (-ed) vs. irregulares (go→went, meet→met)',
          explanation:
            'Verbos regulares ganham "-ed" no passado (launch → launched). Os mais comuns do dia a dia são irregulares e mudam de forma: meet → met, go → went.',
          dontSay: 'Last week we launch and meet a partner.',
          sayInstead: 'Last week we launched and met a partner.',
          audioExample: 'Yesterday, I met a new partner and everything went well.',
        },
        {
          title: 'Perguntas e negativas no passado: "Did / didn’t" + verbo base',
          explanation:
            'Quando usar "Did" na pergunta ou "didn’t" na negativa, o verbo principal volta para a forma normal (sem "-ed" e sem forma irregular).',
          dontSay: 'Did you went to the meeting? / We didn’t launched.',
          sayInstead: 'Did you go to the meeting? / We didn’t launch.',
          audioExample: 'Did you meet the new partner yesterday?',
        },
      ],
    },
  },
  {
    slug: 'en-confirmando-mensagens',
    exactTitle: 'confirmando reuniões por mensagem',
    keywords: ['confirmando', 'mensagem', 'e-mail', 'email'],
    data: {
      quickWords: [
        { en: 'confirming', pt: 'confirmando' },
        { en: 'reschedule', pt: 'remarcar' },
        { en: 'let me know', pt: 'me avise' },
        { en: 'looking forward to', pt: 'aguardando ansiosamente' },
        { en: 'available', pt: 'disponível' },
        { en: 'attached', pt: 'em anexo' },
        { en: 'best regards', pt: 'atenciosamente' },
      ],
      glossary: [
        {
          category: 'Confirmação & Disponibilidade',
          items: [
            { term: 'Just confirming our meeting...', pt: 'Apenas confirmando nossa reunião...', example: 'Hi, just confirming our meeting at 3 p.m.' },
            { term: 'Are you available at...?', pt: 'Você está disponível às...?' },
            { term: 'reschedule / postpone', pt: 'remarcar / adiar' },
            { term: 'Please find attached', pt: 'Segue em anexo' },
          ],
        },
        {
          category: 'Fechamentos Profissionais',
          items: [
            { term: 'Please let me know if...', pt: 'Por favor, me avise se...', example: 'Please let me know if you need anything.' },
            { term: 'Looking forward to speaking with you', pt: 'Aguardo falar com você', example: 'Looking forward to speaking with you.' },
            { term: 'Best regards / Talk soon', pt: 'Atenciosamente / Falamos em breve' },
            { term: 'Thanks in advance', pt: 'Obrigado desde já' },
          ],
        },
      ],
      grammarRules: [
        {
          title: '"Looking forward to" + verbo com "-ING"',
          explanation:
            'Apesar do "to", a expressão "looking forward to" exige o próximo verbo terminando em "-ing" (speaking, meeting, hearing).',
          dontSay: 'Looking forward to speak with you.',
          sayInstead: 'Looking forward to speaking with you.',
          audioExample: 'Looking forward to speaking with you at 3 p.m.',
        },
        {
          title: '"Let me know if..." (sem "to" depois de "let")',
          explanation:
            'A estrutura "let + pessoa + verbo" nunca leva "to" antes do verbo. Use sempre "let me know" para pedir confirmação ou retorno.',
          dontSay: 'Please let me to know if you need anything.',
          sayInstead: 'Please let me know if you need anything.',
          audioExample: 'Please let me know if you need to reschedule.',
        },
      ],
    },
  },
];

/**
 * Catálogo pedagógico exclusivo para cada uma das 10 lições publicadas de Espanhol (Espanha / Cervantes).
 */
export const SPANISH_LESSON_PEDAGOGY: LessonPedagogyEntry[] = [
  {
    slug: 'es-encantado-conocerte',
    exactTitle: 'encantado de conocerte',
    keywords: ['encantado', 'conocerte', 'saludo', 'presentaci'],
    data: {
      quickWords: [
        { en: 'mucho gusto', pt: 'muito prazer' },
        { en: 'encantado', pt: 'prazer em conhecer' },
        { en: 'fundador', pt: 'fundador' },
        { en: 'empresa', pt: 'empresa' },
        { en: '¿a qué te dedicas?', pt: 'com o que você trabalha?' },
        { en: 'socio', pt: 'sócio' },
      ],
      glossary: [
        {
          category: 'Cumprimentos & Cortesia (Espanha)',
          items: [
            { term: '¡Hola! Encantado de conocerte.', pt: 'Olá! Prazer em conhecê-lo(a).', example: '¡Hola! Encantado de conocerte.' },
            { term: '¡Buenos días! / ¡Buenas tardes!', pt: 'Bom dia! / Boa tarde!' },
            { term: '¿A qué te dedicas?', pt: 'Com o que você trabalha?', example: '¿A qué te dedicas?' },
            { term: '¿Cómo estás? / ¿Cómo está usted?', pt: 'Como vai? (informal / formal)' },
          ],
        },
        {
          category: 'Profissão & Apresentação',
          items: [
            { term: 'Soy fundador de una empresa.', pt: 'Sou fundador de uma empresa.', example: 'Soy fundador de una empresa.' },
            { term: 'director / gerente', pt: 'diretor / gerente' },
            { term: 'cliente / equipo', pt: 'cliente / equipe' },
            { term: 'socio / socia', pt: 'sócio / sócia' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Tú (informal) vs. Usted (formal na Espanha)',
          explanation:
            'Na Espanha, use "tú" com colegas e novos contatos em eventos descontraídos, e "usted" com clientes formais ou pessoas mais velhas.',
          dontSay: '¿Cómo te llamas usted?',
          sayInstead: '¿Cómo se llama usted? / ¿Cómo te llamas?',
          audioExample: '¡Hola! ¿A qué te dedicas? Encantado de conocerte.',
        },
        {
          title: 'Verbo SER para profissão sem artigo',
          explanation:
            'Em espanhol, ao dizer sua profissão com o verbo "ser", não se usa "un/una" antes do cargo ("Soy fundador", não "Soy un fundador").',
          dontSay: 'Yo soy un ingeniero.',
          sayInstead: 'Soy ingeniero. / Soy fundador.',
          audioExample: 'Soy fundador de una empresa de tecnología.',
        },
      ],
    },
  },
  {
    slug: 'es-empresa-ciudad',
    exactTitle: 'hablando de tu empresa y ciudad',
    keywords: ['empresa', 'ciudad'],
    data: {
      quickWords: [
        { en: 'oficina', pt: 'escritório' },
        { en: 'tecnología', pt: 'tecnologia' },
        { en: 'centro', pt: 'centro da cidade' },
        { en: 'colaboramos', pt: 'colaboramos' },
        { en: 'toda Europa', pt: 'toda a Europa' },
        { en: 'sede', pt: 'sede / matriz' },
      ],
      glossary: [
        {
          category: 'Empresa & Localização',
          items: [
            { term: 'Nuestra oficina está en el centro.', pt: 'Nosso escritório fica no centro.', example: 'Nuestra oficina está en el centro de la ciudad.' },
            { term: 'empresa de tecnología', pt: 'empresa de tecnologia', example: 'Trabajo en una empresa de tecnología en Madrid.' },
            { term: 'sede / sucursal', pt: 'sede / filial' },
            { term: 'equipo remoto', pt: 'equipe remota' },
          ],
        },
        {
          category: 'Clientes & Atuação',
          items: [
            { term: 'Colaboramos con clientes...', pt: 'Colaboramos com clientes...', example: 'Colaboramos con clientes de toda Europa.' },
            { term: 'mercado internacional', pt: 'mercado internacional' },
            { term: 'servicios digitales', pt: 'serviços digitais' },
            { term: 'en toda España', pt: 'em toda a Espanha' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'SER (origem) vs. ESTAR (localização física)',
          explanation:
            'Para dizer de onde você é, use "SER" ("Soy de Brasil"). Para dizer onde fica um prédio ou escritório, use sempre "ESTAR" ("Nuestra oficina está en Madrid").',
          dontSay: 'Nuestra oficina es en el centro.',
          sayInstead: 'Nuestra oficina está en el centro.',
          audioExample: 'Nuestra oficina está en el centro de la ciudad.',
        },
        {
          title: 'Preposições "trabajar en" e "colaborar con"',
          explanation:
            'Diga "trabajo en + empresa/cidade" e "colaboramos con + clientes". Lembre que "oficina" em espanhol significa escritório.',
          dontSay: 'Trabajo a una empresa. / Colaboramos de clientes.',
          sayInstead: 'Trabajo en una empresa. / Colaboramos con clientes.',
          audioExample: 'Colaboramos con clientes de toda Europa.',
        },
      ],
    },
  },
  {
    slug: 'es-jornada-laboral',
    exactTitle: 'mi jornada laboral',
    keywords: ['jornada', 'laboral', 'rutina'],
    data: {
      quickWords: [
        { en: 'por la mañana', pt: 'de manhã' },
        { en: 'empiezo', pt: 'começo' },
        { en: 'a las nueve', pt: 'às nove' },
        { en: 'normalmente', pt: 'normalmente' },
        { en: 'vale, perfecto', pt: 'certo, perfeito' },
        { en: 'reuniones', pt: 'reuniões' },
      ],
      glossary: [
        {
          category: 'Horários & Rotina (Espanha)',
          items: [
            { term: 'empezar a trabajar', pt: 'começar a trabalhar', example: 'Normalmente empiezo a trabajar a las nueve.' },
            { term: 'por la mañana', pt: 'pela manhã', example: 'Por la mañana tengo reuniones.' },
            { term: 'por la tarde / por la noche', pt: 'à tarde / à noite' },
            { term: 'a la una / a las nueve', pt: 'à uma / às nove' },
          ],
        },
        {
          category: 'Expressões Reais na Espanha',
          items: [
            { term: 'Vale, perfecto.', pt: 'Combinado, perfeito.', example: 'Vale, perfecto.' },
            { term: 'jornada laboral', pt: 'expediente de trabalho' },
            { term: 'revisar el correo', pt: 'checar e-mails' },
            { term: 'descansar / comer', pt: 'descansar / almoçar' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Horas com "a la / a las"',
          explanation:
            'Para dizer a que horas algo acontece em espanhol, use "a la una" (1h, singular) e "a las..." para todas as outras horas.',
          dontSay: 'Empiezo en las nueve.',
          sayInstead: 'Empiezo a las nueve.',
          audioExample: 'Normalmente empiezo a trabajar a las nueve.',
        },
        {
          title: 'Períodos do dia usam "por la"',
          explanation:
            'Diferente do português ("de manhã"), na Espanha o mais natural para rotina é "por la mañana / por la tarde / por la noche".',
          dontSay: 'En la mañana tengo reuniones.',
          sayInstead: 'Por la mañana tengo reuniones.',
          audioExample: 'Por la mañana tengo reuniones.',
        },
      ],
    },
  },
  {
    slug: 'es-agenda-semanal',
    exactTitle: 'agenda semanal y compromisos',
    keywords: ['agenda', 'semanal', 'compromiso'],
    data: {
      quickWords: [
        { en: 'los lunes', pt: 'às segundas-feiras' },
        { en: 'el miércoles', pt: 'na quarta-feira' },
        { en: 'hueco', pt: 'horário livre na agenda' },
        { en: 'equipo', pt: 'equipe' },
        { en: 'visito', pt: 'visito' },
        { en: 'esta semana', pt: 'esta semana' },
      ],
      glossary: [
        {
          category: 'Dias da Semana em Espanhol',
          items: [
            { term: 'los lunes', pt: 'às segundas (toda semana)', example: 'Los lunes tengo reunión con el equipo.' },
            { term: 'el miércoles por la tarde', pt: 'na quarta à tarde', example: 'El miércoles por la tarde visito a un cliente.' },
            { term: 'el viernes / el fin de semana', pt: 'na sexta / no fim de semana' },
            { term: 'esta semana', pt: 'esta semana' },
          ],
        },
        {
          category: 'Agenda & Disponibilidade',
          items: [
            { term: 'tener hueco en la agenda', pt: 'ter horário livre na agenda', example: '¿Tienes hueco en tu agenda esta semana?' },
            { term: 'reunión con el equipo', pt: 'reunião com a equipe' },
            { term: 'visitar a un cliente', pt: 'visitar um cliente' },
            { term: 'compromiso', pt: 'compromisso' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Dias da semana com "el / los" (sem "en")',
          explanation:
            'Em espanhol não se usa "en" para dias da semana. Use "el lunes" (um dia específico) ou "los lunes" (toda segunda-feira).',
          dontSay: 'En los lunes tengo reunión.',
          sayInstead: 'Los lunes tengo reunión con el equipo.',
          audioExample: 'Los lunes tengo reunión con el equipo.',
        },
        {
          title: 'Expressão "tener hueco" na Espanha',
          explanation:
            'Para perguntar se alguém tem um espaço livre na agenda, espanhóis dizem naturalmente "¿Tienes hueco en tu agenda?" ("hueco" = brecha/vaga).',
          dontSay: '¿Tienes espacio vacío en tu calendario?',
          sayInstead: '¿Tienes hueco en tu agenda esta semana?',
          audioExample: '¿Tienes hueco en tu agenda esta semana?',
        },
      ],
    },
  },
  {
    slug: 'es-bar-madrid',
    exactTitle: 'pidiendo en un bar en madrid',
    keywords: ['bar', 'madrid', 'pidiendo'],
    data: {
      quickWords: [
        { en: 'café con leche', pt: 'café com leite' },
        { en: 'la cuenta', pt: 'a conta' },
        { en: '¿me pones...?', pt: 'me vê / pode servir...?' },
        { en: 'metro', pt: 'metrô' },
        { en: 'estación', pt: 'estação' },
        { en: 'por favor', pt: 'por favor' },
      ],
      glossary: [
        {
          category: 'Pedindo em Bares & Cafés (Espanha)',
          items: [
            { term: '¿Me pones un café con leche?', pt: 'Me vê um café com leite?', example: '¿Me pones un café con leche, por favor?' },
            { term: '¿Nos trae la cuenta?', pt: 'Nos traz a conta?', example: '¿Nos trae la cuenta cuando pueda?' },
            { term: 'una caña / un agua con gas', pt: 'um chope / água com gás' },
            { term: 'una tapa / una ración', pt: 'porção pequena / porção para dividir' },
          ],
        },
        {
          category: 'Orientação na Cidade',
          items: [
            { term: '¿Dónde está la estación de metro?', pt: 'Onde fica a estação de metrô?', example: '¿Dónde está la estación de metro?' },
            { term: 'a la derecha / a la izquierda', pt: 'à direita / à esquerda' },
            { term: 'todo recto', pt: 'sempre em frente' },
            { term: 'cerca / lejos', pt: 'perto / longe' },
          ],
        },
      ],
      grammarRules: [
        {
          title: '"¿Me pones...?" é o jeito natural na Espanha',
          explanation:
            'Em bares e cafés de Madrid, o verbo "poner" substitui "dar/trazer" com muita naturalidade ("¿Me pones un café?"). Não soa rude como parece em português!',
          dontSay: 'Dame un café con leche.',
          sayInstead: '¿Me pones un café con leche, por favor?',
          audioExample: '¿Me pones un café con leche, por favor?',
        },
        {
          title: 'Cortesia com "cuando pueda"',
          explanation:
            'Para pedir a conta com elegância em espanhol formal ("usted"), acrescente "cuando pueda" (quando puder).',
          dontSay: 'Tráeme la cuenta ahora.',
          sayInstead: '¿Nos trae la cuenta cuando pueda?',
          audioExample: '¿Nos trae la cuenta cuando pueda?',
        },
      ],
    },
  },
  {
    slug: 'es-aeroporto-transporte',
    exactTitle: 'en el aeropuerto y transporte',
    keywords: ['aeropuerto', 'transporte'],
    data: {
      quickWords: [
        { en: 'facturación', pt: 'check-in / despacho' },
        { en: 'vuelo', pt: 'voo' },
        { en: 'puerta', pt: 'portão de embarque' },
        { en: 'mostrador', pt: 'balcão' },
        { en: 'desde', pt: 'a partir de / saindo de' },
        { en: 'llego al centro', pt: 'chego ao centro' },
      ],
      glossary: [
        {
          category: 'Aeroporto na Espanha',
          items: [
            { term: 'mostrador de facturación', pt: 'balcão de check-in', example: '¿Dónde está el mostrador de facturación?' },
            { term: 'puerta de embarque', pt: 'portão de embarque', example: 'Mi vuelo sale a las diez desde la puerta B4.' },
            { term: 'tarjeta de embarque', pt: 'cartão de embarque' },
            { term: 'equipaje de mano', pt: 'bagagem de mão' },
          ],
        },
        {
          category: 'Chegando ao Centro',
          items: [
            { term: '¿Cómo llego al centro?', pt: 'Como chego ao centro?', example: '¿Cómo llego al centro desde el aeropuerto?' },
            { term: 'tren de cercanías / metro', pt: 'trem suburbano / metrô' },
            { term: 'parada de taxis', pt: 'ponto de táxi' },
            { term: 'retrasado / puntual', pt: 'atrasado / pontual' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Localização sempre usa "¿Dónde está...?"',
          explanation:
            'Para perguntar onde fica qualquer lugar (balcão, portão, hotel), use sempre "estar": "¿Dónde está el mostrador?".',
          dontSay: '¿Dónde es el mostrador de facturación?',
          sayInstead: '¿Dónde está el mostrador de facturación?',
          audioExample: '¿Dónde está el mostrador de facturación?',
        },
        {
          title: '"Desde" (origem) vs. "al / hacia" (destino)',
          explanation:
            'Use "desde" para o ponto de partida ("desde el aeropuerto") e "al" (a + el) para o destino ("llego al centro").',
          dontSay: '¿Cómo llego en el centro desde aeropuerto?',
          sayInstead: '¿Cómo llego al centro desde el aeropuerto?',
          audioExample: 'Mi vuelo sale a las diez desde la puerta B4.',
        },
      ],
    },
  },
  {
    slug: 'es-quedar-reunion',
    exactTitle: 'quedar para una reunión',
    keywords: ['quedar', 'reunión', 'reunion'],
    data: {
      quickWords: [
        { en: 'quedar', pt: 'marcar de se encontrar' },
        { en: 'informe', pt: 'relatório' },
        { en: 'ordenador', pt: 'computador (Espanha)' },
        { en: 'el jueves', pt: 'na quinta-feira' },
        { en: 'proyecto', pt: 'projeto' },
        { en: '¿te viene bien?', pt: 'fica bom para você?' },
      ],
      glossary: [
        {
          category: 'Combinando Encontros (Espanha)',
          items: [
            { term: '¿Cuándo quedamos?', pt: 'Quando marcamos de nos encontrar?', example: '¿Cuándo quedamos para hablar del proyecto?' },
            { term: '¿Te viene bien el jueves?', pt: 'Fica bom para você na quinta?', example: '¿Te viene bien el jueves?' },
            { term: 'me viene genial', pt: 'fica ótimo para mim' },
            { term: 'cambiar de día', pt: 'trocar de dia' },
          ],
        },
        {
          category: 'Vocabulário de Escritório (Espanha)',
          items: [
            { term: 'ordenador', pt: 'computador (na Espanha)', example: 'Te envío el informe desde el ordenador.' },
            { term: 'móvil', pt: 'celular (na Espanha)' },
            { term: 'informe / presentación', pt: 'relatório / apresentação' },
            { term: 'enviar por correo', pt: 'enviar por e-mail' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Verbo "quedar" na Espanha = marcar encontro',
          explanation:
            'Diferente do português "ficar", em espanhol da Espanha "quedar con alguien" significa combinar um encontro ou reunião ("¿Cuándo quedamos?").',
          dontSay: '¿Cuándo marcamos para hablar?',
          sayInstead: '¿Cuándo quedamos para hablar del proyecto?',
          audioExample: '¿Cuándo quedamos para hablar del proyecto?',
        },
        {
          title: '"¿Te viene bien...?" para combinar horário',
          explanation:
            'Para perguntar se um dia ou horário funciona bem para o outro lado, use "¿Te viene bien + dia/hora?" (formal: "¿Le viene bien?").',
          dontSay: '¿Está bueno para ti el jueves?',
          sayInstead: '¿Te viene bien el jueves?',
          audioExample: '¿Te viene bien el jueves por la mañana?',
        },
      ],
    },
  },
  {
    slug: 'es-aclaraciones-videollamadas',
    exactTitle: 'pedir aclaraciones en videollamadas',
    keywords: ['aclaracion', 'videollamada'],
    data: {
      quickWords: [
        { en: 'perdona', pt: 'desculpa (tú)' },
        { en: 'más despacio', pt: 'mais devagar' },
        { en: 'plazo', pt: 'prazo' },
        { en: '¿a qué te refieres?', pt: 'o que você quer dizer?' },
        { en: 'siguientes pasos', pt: 'próximos passos' },
        { en: 'confirmar', pt: 'confirmar' },
      ],
      glossary: [
        {
          category: 'Esclarecendo em Videollamadas',
          items: [
            { term: 'Perdona, ¿puedes repetir...?', pt: 'Desculpe, pode repetir...?', example: 'Perdona, ¿puedes repetir eso más despacio?' },
            { term: '¿A qué te refieres con...?', pt: 'O que você quer dizer com...?', example: '¿A qué te refieres exactamente con ese plazo?' },
            { term: 'más despacio, por favor', pt: 'mais devagar, por favor' },
            { term: 'se escucha cortado', pt: 'está falhando o áudio' },
          ],
        },
        {
          category: 'Fechamento & Próximos Passos',
          items: [
            { term: 'Vamos a confirmar...', pt: 'Vamos confirmar...', example: 'Vamos a confirmar los siguientes pasos.' },
            { term: 'compartir pantalla', pt: 'compartilhar tela' },
            { term: 'resumen de la llamada', pt: 'resumo da chamada' },
            { term: 'plazo de entrega', pt: 'prazo de entrega' },
          ],
        },
      ],
      grammarRules: [
        {
          title: '"¿Puedes + infinitivo?" em calls',
          explanation:
            'Para pedir algo rápido e direto a um colega em videochamada, use "¿Puedes repetir?" (sem conjugar o segundo verbo).',
          dontSay: '¿Puedes repites eso más despacio?',
          sayInstead: '¿Puedes repetir eso más despacio?',
          audioExample: 'Perdona, ¿puedes repetir eso más despacio?',
        },
        {
          title: '"Ir a + infinitivo" para próximos passos',
          explanation:
            'Em espanhol, diferente do português "vamos confirmar", você sempre coloca a preposição "a" entre "vamos" e o verbo: "Vamos a confirmar".',
          dontSay: 'Vamos confirmar los siguientes pasos.',
          sayInstead: 'Vamos a confirmar los siguientes pasos.',
          audioExample: 'Vamos a confirmar los siguientes pasos.',
        },
      ],
    },
  },
  {
    slug: 'es-experiencias-recientes',
    exactTitle: 'lo que hemos hecho esta semana',
    keywords: ['hemos hecho', 'esta semana', 'perfecto', 'reciente'],
    data: {
      quickWords: [
        { en: 'esta semana', pt: 'esta semana' },
        { en: 'he hablado', pt: 'eu falei (recente)' },
        { en: 'hemos cerrado', pt: 'fechamos (hoje)' },
        { en: 'acuerdo', pt: 'acordo' },
        { en: '¿has recibido?', pt: 'você recebeu?' },
        { en: 'hoy', pt: 'hoje' },
      ],
      glossary: [
        {
          category: 'Pretérito Perfecto (Espanha)',
          items: [
            { term: 'Esta semana he hablado...', pt: 'Esta semana falei...', example: 'Esta semana he hablado con varios clientes.' },
            { term: 'Hoy hemos cerrado un acuerdo.', pt: 'Hoje fechamos um acordo.', example: 'Hoy hemos cerrado un acuerdo.' },
            { term: '¿Has recibido mi correo?', pt: 'Você recebeu meu e-mail?', example: '¿Has recibido mi correo?' },
            { term: 'esta mañana / este mes', pt: 'esta manhã / este mês' },
          ],
        },
        {
          category: 'Particípios Úteis',
          items: [
            { term: 'hablado / cerrado / enviado', pt: 'falado / fechado / enviado (-ado)' },
            { term: 'recibido / vendido', pt: 'recebido / vendido (-ido)' },
            { term: 'hecho (hacer)', pt: 'feito (irregular)' },
            { term: 'visto (ver)', pt: 'visto (irregular)' },
          ],
        },
      ],
      grammarRules: [
        {
          title: 'Pretérito Perfecto Compuesto na Espanha (hoy / esta semana)',
          explanation:
            'Na Espanha, sempre que o tempo ainda não acabou ("hoy", "esta semana", "este mes"), usa-se "he/has/ha/hemos + particípio".',
          dontSay: 'Hoy cerramos un acuerdo (menos natural na Espanha).',
          sayInstead: 'Hoy hemos cerrado un acuerdo.',
          audioExample: 'Hoy hemos cerrado un acuerdo con un nuevo cliente.',
        },
        {
          title: 'Particípios regulares "-ado / -ido" e irregulares ("hecho")',
          explanation:
            'Verbos -AR viram "-ado" (hablado, cerrado) e -ER/-IR viram "-ido" (recibido). Alguns são irregulares: hacer → hecho, ver → visto.',
          dontSay: 'Lo que hemos hacido esta semana.',
          sayInstead: 'Lo que hemos hecho esta semana.',
          audioExample: 'Esta semana he hablado con varios clientes.',
        },
      ],
    },
  },
  {
    slug: 'es-confirmando-reuniones',
    exactTitle: 'confirmando reuniones por mensaje',
    keywords: ['confirmando', 'mensaje', 'correo'],
    data: {
      quickWords: [
        { en: 'confirmar', pt: 'confirmar' },
        { en: 'avísame', pt: 'me avise' },
        { en: 'cambiar la hora', pt: 'mudar o horário' },
        { en: 'a la espera', pt: 'aguardando' },
        { en: 'confirmación', pt: 'confirmação' },
        { en: 'a las tres', pt: 'às 15h' },
      ],
      glossary: [
        {
          category: 'Confirmando por Mensagem',
          items: [
            { term: 'solo para confirmar...', pt: 'apenas para confirmar...', example: 'Hola, solo para confirmar nuestra reunión a las tres.' },
            { term: 'Avísame si necesitas...', pt: 'Me avise se precisar...', example: 'Avísame si necesitas cambiar la hora.' },
            { term: 'cambiar la hora / aplazar', pt: 'mudar a hora / adiar' },
            { term: 'adjunto el documento', pt: 'anexo o documento' },
          ],
        },
        {
          category: 'Fechamentos Formais & Diretos',
          items: [
            { term: 'Quedo a la espera de...', pt: 'Fico aguardando...', example: 'Quedo a la espera de tu confirmación.' },
            { term: 'Un saludo / Saludos', pt: 'Um abraço / Atenciosamente' },
            { term: 'Gracias de antemano', pt: 'Obrigado antecipadamente' },
            { term: 'Hablamos pronto', pt: 'Falamos em breve' },
          ],
        },
      ],
      grammarRules: [
        {
          title: '"Para + infinitivo" indicando objetivo',
          explanation:
            'Use "para + verbo no infinitivo" para deixar claro o motivo da sua mensagem ("solo para confirmar nuestra reunión").',
          dontSay: 'Solo para confirmando la reunión.',
          sayInstead: 'Solo para confirmar nuestra reunión.',
          audioExample: 'Hola, solo para confirmar nuestra reunión a las tres.',
        },
        {
          title: 'Imperativo com pronome junto: "Avísame"',
          explanation:
            'Em espanhol, nos comandos afirmativos o pronome vai colado no final do verbo: "Avísame" (tú) ou "Avíseme" (usted), nunca antes ("Me avisa").',
          dontSay: 'Me avisa si necesitas cambiar.',
          sayInstead: 'Avísame si necesitas cambiar la hora.',
          audioExample: 'Avísame si necesitas cambiar la hora.',
        },
      ],
    },
  },
];
