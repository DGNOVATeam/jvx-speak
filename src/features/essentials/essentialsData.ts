import type { EssentialBlockId } from './essentialsEngine';

export interface EssentialBlockData {
  id: EssentialBlockId;
  order: number;
  title: string;
  subtitle: string;
  badge: string;
  trapPreview: string;
  summaryPt: string;
  keyRules: Array<{ title: string; detailPt: string; exampleEn: string }>;
  brTraps: Array<{ wrong: string; right: string; whyPt: string; audioEn: string }>;
  examples: Array<{ display: string; spokenEn: string; pt: string }>;
}

export const ESSENTIAL_BLOCKS: EssentialBlockData[] = [
  {
    id: 'numbers',
    order: 1,
    title: 'Números & Armadilhas (0–1M)',
    subtitle: '13 vs 30, centenas em pares e vírgula/ponto invertidos',
    badge: 'Base nº 1',
    trapPreview: '13 (thirTEEN) vs 30 (THIRty)',
    summaryPt:
      'No inglês rápido, o segredo para diferenciar 13/30, 14/40 e 15/50 não é só ouvir o "n" final — é ouvir ONDE cai a sílaba forte.',
    keyRules: [
      {
        title: 'Regra do -TEEN vs -TY',
        detailPt: 'Nos números 13 a 19 a força vai no FINAL (thirTEEN). De 30 a 90 a força vai no INÍCIO (THIRty).',
        exampleEn: 'thirteen, thirty, fourteen, forty, fifteen, fifty',
      },
      {
        title: 'Milhares falados como centenas',
        detailPt: 'Entre 1,100 e 9,900, nativos agrupam de 2 em 2: 1,200 vira "twelve hundred".',
        exampleEn: 'That laptop costs fifteen hundred dollars.',
      },
      {
        title: 'Ponto e vírgula invertidos',
        detailPt: 'No inglês, vírgula separa milhar (1,500) e ponto separa decimal (1,500.50).',
        exampleEn: 'one thousand five hundred point five',
      },
    ],
    brTraps: [
      {
        wrong: 'Ouvir "thírdi" e achar que é 13',
        right: 'THIRty = 30 · thirTEEN = 13',
        whyPt: 'O "t" de thirty costuma soar suave como "d" no inglês americano.',
        audioEn: 'thirty. thirteen.',
      },
      {
        wrong: 'Escrever R$ 1.500,50 em inglês',
        right: '$1,500.50',
        whyPt: 'Trocar ponto por vírgula gera confusão grave em contratos e cotações.',
        audioEn: 'one thousand five hundred point five zero',
      },
    ],
    examples: [
      { display: '13 / 30', spokenEn: 'thirteen, thirty', pt: 'treze / trinta' },
      { display: '14 / 40', spokenEn: 'fourteen, forty', pt: 'quatorze / quarenta' },
      { display: '15 / 50', spokenEn: 'fifteen, fifty', pt: 'quinze / cinquenta' },
      { display: '1,200', spokenEn: 'twelve hundred', pt: 'mil e duzentos (natural)' },
      { display: '2,500', spokenEn: 'twenty-five hundred', pt: 'dois mil e quinhentos' },
      { display: '1,000,000', spokenEn: 'one million', pt: 'um milhão' },
    ],
  },
  {
    id: 'money',
    order: 2,
    title: 'Dinheiro, Preços & Pagamentos',
    subtitle: 'Como nativos falam preços, centavos, troco e gorjeta',
    badge: 'Compras & Viagem',
    trapPreview: '$19.99 = nineteen ninety-nine',
    summaryPt:
      'No caixa ou restaurante quase ninguém diz "dollars and cents". Eles quebram o preço em dois blocos diretos.',
    keyRules: [
      {
        title: 'Preço curto sem dizer "dollars"',
        detailPt: 'Fale a parte inteira + os centavos direto: $19.99 → "nineteen ninety-nine".',
        exampleEn: 'The total is nineteen ninety-nine.',
      },
      {
        title: 'Zero antes do centavo vira "OH"',
        detailPt: 'Quando os centavos são de 01 a 09, fale "oh": $14.05 → "fourteen oh five".',
        exampleEn: 'It is fourteen oh five.',
      },
      {
        title: 'Frases de caixa e pagamento',
        detailPt: 'Use "How much is this?" para perguntar o preço e "Keep the change" para deixar troco.',
        exampleEn: 'Can I pay by card? Keep the change.',
      },
    ],
    brTraps: [
      {
        wrong: 'Falar "nineteen dot ninety-nine"',
        right: 'nineteen ninety-nine',
        whyPt: 'Em preços NÃO se fala "dot" nem "point" — pula direto para os centavos.',
        audioEn: 'nineteen ninety-nine',
      },
      {
        wrong: 'Confundir $14.50 com $40.50',
        right: 'fourTEEN fifty vs FORty fifty',
        whyPt: 'Treine esse par no ouvido até sair automático.',
        audioEn: 'fourteen fifty. forty fifty.',
      },
    ],
    examples: [
      { display: '$2.50', spokenEn: 'two fifty', pt: 'dois e cinquenta' },
      { display: '$14.05', spokenEn: 'fourteen oh five', pt: 'quatorze e cinco' },
      { display: '$19.99', spokenEn: 'nineteen ninety-nine', pt: 'dezenove e noventa e nove' },
      { display: '€45.00', spokenEn: 'forty-five euros', pt: 'quarenta e cinco euros' },
      { display: '£120.00', spokenEn: 'one hundred twenty pounds', pt: 'cento e vinte libras' },
      { display: '15% tip', spokenEn: 'fifteen percent tip', pt: 'gorjeta de 15%' },
    ],
  },
  {
    id: 'time',
    order: 3,
    title: 'Horas & Agenda (AM / PM)',
    subtitle: 'Relógio digital, quarter/half past e meio-dia vs meia-noite',
    badge: 'Agenda & Calls',
    trapPreview: '12:00 PM = meio-dia · 12:00 AM = meia-noite',
    summaryPt:
      'Para não perder reunião internacional ou voo, domine os dois jeitos de falar horas: o digital (rápido) e o natural (past / to).',
    keyRules: [
      {
        title: 'Modo digital (o mais fácil e seguro)',
        detailPt: 'Fale hora + minuto: 2:30 = "two thirty", 3:05 = "three oh five".',
        exampleEn: 'Our call starts at two thirty PM.',
      },
      {
        title: 'Modo natural (past / to)',
        detailPt: 'De :01 a :30 use "past" (depois). De :31 a :59 use "to" (para a próxima hora).',
        exampleEn: 'quarter past three. quarter to four.',
      },
      {
        title: 'Preposição exata para horários',
        detailPt: 'Use sempre AT para hora exata: "at 9 AM", "at noon", "at midnight".',
        exampleEn: 'See you at half past ten.',
      },
    ],
    brTraps: [
      {
        wrong: 'Achar que 12:00 PM é meia-noite',
        right: '12:00 PM = noon · 12:00 AM = midnight',
        whyPt: 'AM começa à meia-noite (00:00) e PM começa ao meio-dia (12:00).',
        audioEn: 'Twelve PM is noon. Twelve AM is midnight.',
      },
      {
        wrong: 'Dizer "in 8 o\'clock"',
        right: 'at 8 o\'clock',
        whyPt: 'Em inglês, horário fixo sempre usa a preposição "at".',
        audioEn: 'The meeting is at eight o\'clock.',
      },
    ],
    examples: [
      { display: '03:00', spokenEn: 'three o\'clock', pt: 'três em ponto' },
      { display: '03:05', spokenEn: 'three oh five', pt: 'três e cinco' },
      { display: '03:15', spokenEn: 'quarter past three', pt: 'três e quinze' },
      { display: '07:30', spokenEn: 'half past seven', pt: 'sete e meia' },
      { display: '03:45', spokenEn: 'quarter to four', pt: 'quinze para as quatro' },
      { display: '12:00 PM', spokenEn: 'twelve PM, noon', pt: 'meio-dia' },
    ],
  },
  {
    id: 'dates',
    order: 4,
    title: 'Datas, Meses & Anos',
    subtitle: 'Ordinais (1st, 2nd, 3rd), EUA vs Europa e anos em pares',
    badge: 'Contratos & Viagem',
    trapPreview: '04/07 nos EUA = 7 de abril!',
    summaryPt:
      'Datas mudam de ordem nos EUA (MÊS/DIA), usam números ordinais na fala e os anos são quebrados ao meio.',
    keyRules: [
      {
        title: 'Formato EUA (MM/DD) vs Europa (DD/MM)',
        detailPt: 'Nos EUA, 04/07 significa April 7th (7 de abril). Em contratos internacionais, escreva o mês por extenso!',
        exampleEn: 'April seventh, twenty twenty-six.',
      },
      {
        title: 'Anos lidos de 2 em 2',
        detailPt: '1985 → "nineteen eighty-five". 2026 → "twenty twenty-six".',
        exampleEn: 'I was born in nineteen eighty-five.',
      },
      {
        title: 'IN (mês/ano) vs ON (dia específico)',
        detailPt: 'Use IN para mês ou ano ("in July", "in 2026") e ON para dia/data ("on Monday", "on July 4th").',
        exampleEn: 'The launch is on July fourth, in twenty twenty-six.',
      },
    ],
    brTraps: [
      {
        wrong: 'Ler 04/07 em formulário americano como 4 de julho',
        right: '04/07 (US) = April 7th',
        whyPt: 'Sempre confirme se o sistema está em formato MM/DD ou DD/MM.',
        audioEn: 'April seventh',
      },
      {
        wrong: 'Dizer "in Monday"',
        right: 'on Monday',
        whyPt: 'Dias da semana e datas completas sempre pedem ON.',
        audioEn: 'We meet on Monday.',
      },
    ],
    examples: [
      { display: '1st / 2nd / 3rd', spokenEn: 'first, second, third', pt: 'primeiro, segundo, terceiro' },
      { display: '21st / 22nd', spokenEn: 'twenty-first, twenty-second', pt: 'vigésimo primeiro / segundo' },
      { display: '1985', spokenEn: 'nineteen eighty-five', pt: 'ano 1985' },
      { display: '2008', spokenEn: 'two thousand eight', pt: 'ano 2008' },
      { display: '2026', spokenEn: 'twenty twenty-six', pt: 'ano 2026' },
      { display: 'July 4th', spokenEn: 'July fourth', pt: '4 de julho' },
    ],
  },
  {
    id: 'spelling',
    order: 5,
    title: 'Alfabeto, E-mail & Telefones',
    subtitle: 'Soletrar nome, ditar e-mail (@ = at, . = dot) e números repetidos',
    badge: 'Sobrevivência',
    trapPreview: 'A (êi) · E (í) · I (ái) · G (djí) · J (djêi)',
    summaryPt:
      'No aeroporto, hotel ou call, você sempre vai precisar soletrar seu nome ou ditar um e-mail e telefone sem travar.',
    keyRules: [
      {
        title: 'As 5 vogais/consoantes que enganam',
        detailPt: 'Decore como reflexo: A = êi · E = í · I = ái · G = djí · J = djêi · H = êitch · R = ár.',
        exampleEn: 'A, E, I, G, J, H, R',
      },
      {
        title: 'Símbolos de e-mail',
        detailPt: '@ = "at", . = "dot", _ = "underscore", - = "dash".',
        exampleEn: 'name at gmail dot com',
      },
      {
        title: 'Telefones em inglês',
        detailPt: 'O dígito 0 vira "oh". Dois números iguais seguidos viram "double" (55 = double five).',
        exampleEn: 'plus five five, double one, nine oh five',
      },
    ],
    brTraps: [
      {
        wrong: 'Falar a letra "E" como em português',
        right: 'E = "í" · A = "êi" · I = "ái"',
        whyPt: 'Quem fala "E" como "ê" faz o atendente digitar "A"!',
        audioEn: 'A as in alpha. E as in email. I as in ice.',
      },
      {
        wrong: 'Dizer "zero" toda hora no telefone',
        right: '0 = "oh" (mais natural)',
        whyPt: 'Na fala real de telefones e quartos, quase todo mundo diz "oh".',
        audioEn: 'double five oh, two nine',
      },
    ],
    examples: [
      { display: '@', spokenEn: 'at', pt: 'arroba' },
      { display: '.', spokenEn: 'dot', pt: 'ponto (em e-mail/site)' },
      { display: '_', spokenEn: 'underscore', pt: 'underline / sublinhado' },
      { display: '-', spokenEn: 'dash', pt: 'traço / hífen' },
      { display: '550-29', spokenEn: 'double five oh, two nine', pt: 'telefone' },
      { display: 'G vs J', spokenEn: 'G as in George, J as in Julia', pt: 'diferenciar G e J' },
    ],
  },
  {
    id: 'realworld',
    order: 6,
    title: 'Vida Real: Medidas, % & Códigos',
    subtitle: 'Quarto de hotel, portões, frações, porcentagens e temperatura',
    badge: 'Dia a Dia',
    trapPreview: 'Room 402 = four oh two · 3/4 = three quarters',
    summaryPt:
      'Códigos de embarque, descontos, frações e temperatura em Fahrenheit aparecem o tempo todo em viagens e trabalho.',
    keyRules: [
      {
        title: 'Quartos, voos e portões',
        detailPt: 'Fale dígito a dígito, com "oh" no zero: Room 402 → "four oh two", Gate B12 → "B twelve".',
        exampleEn: 'Your room is four oh two, on the fourth floor.',
      },
      {
        title: 'Porcentagens e descontos',
        detailPt: '20% off = vinte por cento de desconto. Atenção novamente a 15% (fifTEEN) vs 50% (FIFty).',
        exampleEn: 'Today everything is fifteen percent off.',
      },
      {
        title: 'Frações e temperatura',
        detailPt: '1/2 = half, 1/4 = a quarter, 3/4 = three quarters. Nos EUA, 77°F ≈ 25°C.',
        exampleEn: 'It is seventy-seven degrees Fahrenheit today.',
      },
    ],
    brTraps: [
      {
        wrong: 'Ouvir "75 degrees" nos EUA e achar que vai morrer de calor',
        right: '77°F ≈ 25°C (temperatura agradável!)',
        whyPt: 'Fórmula rápida: (F − 32) ÷ 2 dá uma ótima aproximação em °C.',
        audioEn: 'Seventy-seven degrees Fahrenheit is twenty-five Celsius.',
      },
      {
        wrong: 'Confundir 15% com 50% em promoção ou negócio',
        right: '15% = fifTEEN percent · 50% = FIFty percent',
        whyPt: 'Sempre confirme o número repetindo devagar em negociações.',
        audioEn: 'fifteen percent. fifty percent.',
      },
    ],
    examples: [
      { display: 'Room 402', spokenEn: 'room four oh two', pt: 'quarto 402' },
      { display: 'Gate B12', spokenEn: 'gate B twelve', pt: 'portão B12' },
      { display: '1/2 · 1/4 · 3/4', spokenEn: 'half, a quarter, three quarters', pt: 'meio, um quarto, três quartos' },
      { display: '15% off', spokenEn: 'fifteen percent off', pt: '15% de desconto' },
      { display: '68°F ≈ 20°C', spokenEn: 'sixty-eight degrees Fahrenheit', pt: 'temperatura amena' },
      { display: '100 km/h', spokenEn: 'one hundred kilometers per hour', pt: 'velocidade' },
    ],
  },
];
