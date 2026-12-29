export interface JvxDialogueLine {
  speaker: string;
  role: 'A' | 'B';
  text_en: string;
  text_pt: string;
}

export interface JvxDialogueEpisode {
  id: string;
  title: string;
  title_pt: string;
  durationLabel: string;
  summary_pt: string;
  lines: JvxDialogueLine[];
  warmup_vocab: Array<{ word: string; translation_pt: string; context_en: string }>;
  quiz: Array<{
    question_en: string;
    options: string[];
    correct_index: number;
    explanation_pt: string;
  }>;
  discussion_prompt: string;
}

export interface JvxDialogueSeries {
  id: string;
  cefr_level: 'A1' | 'A2' | 'B1';
  title: string;
  subtitle_pt: string;
  description_pt: string;
  accent: string;
  episodes: JvxDialogueEpisode[];
}

export const JVX_DIALOGUE_SERIES: JvxDialogueSeries[] = [
  {
    id: 'jvx-a1-dialogues',
    cefr_level: 'A1',
    title: 'JVX American Dialogues',
    subtitle_pt: '8 diálogos curtos e claros do dia a dia',
    description_pt:
      'Conversas reais em Inglês Americano, zero propagandas e legenda bilíngue instantânea. Ideal para iniciantes treinarem ouvido e fala sem travar.',
    accent: 'American',
    episodes: [
      {
        id: 'a1-coffee-shop',
        title: 'Ordering at a Coffee Shop',
        title_pt: 'Pedindo em uma cafeteria',
        durationLabel: '~2 min',
        summary_pt: 'Aprenda a pedir café, tamanho, leite e pagar usando expressões naturais dos EUA.',
        lines: [
          { speaker: 'Barista', role: 'A', text_en: 'Hi there! Welcome in. What can I get for you today?', text_pt: 'Oi! Bem-vindo. O que posso preparar para você hoje?' },
          { speaker: 'Mark', role: 'B', text_en: 'Hi! Can I have a medium iced coffee, please?', text_pt: 'Oi! Pode ser um café gelado médio, por favor?' },
          { speaker: 'Barista', role: 'A', text_en: 'Of course! Would you like milk or sugar in that?', text_pt: 'Claro! Você gostaria de leite ou açúcar?' },
          { speaker: 'Mark', role: 'B', text_en: 'Just a little oat milk, no sugar, please.', text_pt: 'Só um pouco de leite de aveia, sem açúcar, por favor.' },
          { speaker: 'Barista', role: 'A', text_en: 'Got it. Anything to eat today? Our croissants are fresh.', text_pt: 'Anotado. Algo para comer hoje? Nossos croissants estão fresquinhos.' },
          { speaker: 'Mark', role: 'B', text_en: 'Sure, I will take one chocolate croissant.', text_pt: 'Claro, vou querer um croissant de chocolate.' },
          { speaker: 'Barista', role: 'A', text_en: 'Is that for here or to go?', text_pt: 'É para comer aqui ou para viagem?' },
          { speaker: 'Mark', role: 'B', text_en: 'To go, please. I have a meeting in ten minutes.', text_pt: 'Para viagem, por favor. Tenho uma reunião em dez minutos.' },
          { speaker: 'Barista', role: 'A', text_en: 'Your total is eight fifty. You can tap your card right here.', text_pt: 'Seu total é oito e cinquenta. Pode aproximar o cartão bem aqui.' },
          { speaker: 'Mark', role: 'B', text_en: 'Awesome, thank you so much! Have a great day.', text_pt: 'Show, muito obrigado! Tenha um ótimo dia.' },
        ],
        warmup_vocab: [
          { word: 'iced coffee', translation_pt: 'café gelado', context_en: 'Can I have a medium iced coffee, please?' },
          { word: 'to go', translation_pt: 'para viagem', context_en: 'I would like my order to go.' },
          { word: 'eight fifty', translation_pt: 'oito dólares e cinquenta', context_en: 'Your total is eight fifty.' },
        ],
        quiz: [
          {
            question_en: 'What size coffee does Mark order?',
            options: ['Small', 'Medium', 'Large', 'Extra large'],
            correct_index: 1,
            explanation_pt: 'Mark pede "a medium iced coffee" (café gelado médio).',
          },
          {
            question_en: 'Why does Mark want his order to go?',
            options: ['He is going home', 'He has a meeting soon', 'The store is full', 'He forgot his wallet'],
            correct_index: 1,
            explanation_pt: 'Ele diz: "I have a meeting in ten minutes."',
          },
        ],
        discussion_prompt: 'Practice ordering your favorite drink and snack at an American coffee shop!',
      },
      {
        id: 'a1-first-day',
        title: 'First Day at the Office',
        title_pt: 'Primeiro dia no escritório',
        durationLabel: '~2 min',
        summary_pt: 'Apresentação simples no trabalho: nome, cidade, área e boas-vindas de um colega.',
        lines: [
          { speaker: 'Sarah', role: 'A', text_en: 'Good morning! You must be Alex. Nice to meet you.', text_pt: 'Bom dia! Você deve ser o Alex. Prazer em conhecê-lo.' },
          { speaker: 'Alex', role: 'B', text_en: 'Nice to meet you too! Yes, it is my first day here.', text_pt: 'Prazer em conhecê-la também! Sim, é meu primeiro dia aqui.' },
          { speaker: 'Sarah', role: 'A', text_en: 'Welcome to the team! Where are you from?', text_pt: 'Bem-vindo à equipe! De onde você é?' },
          { speaker: 'Alex', role: 'B', text_en: 'I am from Brazil, but I moved here last month.', text_pt: 'Sou do Brasil, mas me mudei para cá no mês passado.' },
          { speaker: 'Sarah', role: 'A', text_en: 'Oh, cool! What team are you joining?', text_pt: 'Que legal! Em qual equipe você está entrando?' },
          { speaker: 'Alex', role: 'B', text_en: 'I am working with the software team as a designer.', text_pt: 'Vou trabalhar com a equipe de software como designer.' },
          { speaker: 'Sarah', role: 'A', text_en: 'Great! The kitchen is right down the hall, and there is free coffee.', text_pt: 'Ótimo! A cozinha fica logo no final do corredor e tem café grátis.' },
          { speaker: 'Alex', role: 'B', text_en: 'That is great news! What time is lunch usually?', text_pt: 'Que ótima notícia! Que horas costuma ser o almoço?' },
          { speaker: 'Sarah', role: 'A', text_en: 'Usually around twelve thirty. Let me know if you want to join us.', text_pt: 'Geralmente por volta de meio-dia e meia. Me avise se quiser ir com a gente.' },
          { speaker: 'Alex', role: 'B', text_en: 'I would love to! Thanks for being so friendly.', text_pt: 'Eu adoraria! Obrigado por ser tão simpática.' },
        ],
        warmup_vocab: [
          { word: 'first day', translation_pt: 'primeiro dia', context_en: 'It is my first day at the new office.' },
          { word: 'down the hall', translation_pt: 'no final do corredor', context_en: 'The kitchen is right down the hall.' },
          { word: 'join us', translation_pt: 'ir com a gente', context_en: 'Let me know if you want to join us for lunch.' },
        ],
        quiz: [
          {
            question_en: 'Where is Alex from?',
            options: ['Spain', 'Canada', 'Brazil', 'Mexico'],
            correct_index: 2,
            explanation_pt: 'Alex responde: "I am from Brazil."',
          },
          {
            question_en: 'What time does the team usually have lunch?',
            options: ['11:30', '12:00', '12:30', '1:30'],
            correct_index: 2,
            explanation_pt: 'Sarah diz: "Usually around twelve thirty."',
          },
        ],
        discussion_prompt: 'Introduce yourself on your first day at a new company in English!',
      },
      {
        id: 'a1-hotel-checkin',
        title: 'Hotel Check-In',
        title_pt: 'Check-in no hotel',
        durationLabel: '~2 min',
        summary_pt: 'Como confirmar reserva, perguntar sobre café da manhã e senha do Wi-Fi.',
        lines: [
          { speaker: 'Clerk', role: 'A', text_en: 'Good afternoon! Welcome to Grand Hotel. How can I help you?', text_pt: 'Boa tarde! Bem-vindo ao Grand Hotel. Como posso ajudar?' },
          { speaker: 'Lucas', role: 'B', text_en: 'Hello! I have a reservation under Lucas Silva.', text_pt: 'Olá! Tenho uma reserva em nome de Lucas Silva.' },
          { speaker: 'Clerk', role: 'A', text_en: 'May I see your passport and a credit card, please?', text_pt: 'Posso ver seu passaporte e um cartão de crédito, por favor?' },
          { speaker: 'Lucas', role: 'B', text_en: 'Sure, here you go.', text_pt: 'Claro, aqui estão.' },
          { speaker: 'Clerk', role: 'A', text_en: 'Thank you. You are booked for three nights in a queen room.', text_pt: 'Obrigado. Sua reserva é para três noites em um quarto queen.' },
          { speaker: 'Lucas', role: 'B', text_en: 'Great! What time is breakfast?', text_pt: 'Ótimo! Que horas é o café da manhã?' },
          { speaker: 'Clerk', role: 'A', text_en: 'Breakfast is served from seven to ten on the second floor.', text_pt: 'O café é servido das sete às dez no segundo andar.' },
          { speaker: 'Lucas', role: 'B', text_en: 'And could I have the Wi-Fi password, please?', text_pt: 'E eu poderia pegar a senha do Wi-Fi, por favor?' },
          { speaker: 'Clerk', role: 'A', text_en: 'Yes, it is written right inside your key card folder. Your room is four zero two.', text_pt: 'Sim, está escrita dentro do envelope do cartão. Seu quarto é o 402.' },
          { speaker: 'Lucas', role: 'B', text_en: 'Thank you very much for your help!', text_pt: 'Muito obrigado pela sua ajuda!' },
        ],
        warmup_vocab: [
          { word: 'reservation under', translation_pt: 'reserva em nome de', context_en: 'I have a reservation under Lucas Silva.' },
          { word: 'here you go', translation_pt: 'aqui está', context_en: 'Here you go, my passport.' },
          { word: 'key card', translation_pt: 'cartão-chave', context_en: 'Your Wi-Fi password is inside the key card folder.' },
        ],
        quiz: [
          {
            question_en: 'How many nights is Lucas staying?',
            options: ['One night', 'Two nights', 'Three nights', 'Four nights'],
            correct_index: 2,
            explanation_pt: 'A recepcionista confirma: "You are booked for three nights."',
          },
          {
            question_en: 'What is Lucas’s room number?',
            options: ['204', '302', '402', '420'],
            correct_index: 2,
            explanation_pt: 'Ela diz "four zero two" (402).',
          },
        ],
        discussion_prompt: 'Roleplay checking in at a hotel and asking about breakfast and check-out time.',
      },
      {
        id: 'a1-directions',
        title: 'Asking for Directions',
        title_pt: 'Pedindo direções na rua',
        durationLabel: '~2 min',
        summary_pt: 'Frases essenciais para perguntar onde fica a estação, virar à esquerda/direita e seguir reto.',
        lines: [
          { speaker: 'Anna', role: 'A', text_en: 'Excuse me, do you speak English?', text_pt: 'Com licença, você fala inglês?' },
          { speaker: 'David', role: 'B', text_en: 'Yes, I do! How can I help you?', text_pt: 'Sim, falo! Como posso te ajudar?' },
          { speaker: 'Anna', role: 'A', text_en: 'Where is the nearest subway station?', text_pt: 'Onde fica a estação de metrô mais próxima?' },
          { speaker: 'David', role: 'B', text_en: 'It is very close. Go straight for two blocks.', text_pt: 'Fica bem perto. Siga reto por dois quarteirões.' },
          { speaker: 'Anna', role: 'A', text_en: 'Okay, straight for two blocks. And then?', text_pt: 'Ok, reto por dois quarteirões. E depois?' },
          { speaker: 'David', role: 'B', text_en: 'Turn left at the big bank on the corner.', text_pt: 'Vire à esquerda no banco grande na esquina.' },
          { speaker: 'Anna', role: 'A', text_en: 'Is it far from the bank?', text_pt: 'Fica longe do banco?' },
          { speaker: 'David', role: 'B', text_en: 'No, just one minute walking. You will see a blue sign.', text_pt: 'Não, apenas um minuto andando. Você vai ver uma placa azul.' },
          { speaker: 'Anna', role: 'A', text_en: 'Thank you so much! You saved me a lot of time.', text_pt: 'Muito obrigada! Você me economizou bastante tempo.' },
          { speaker: 'David', role: 'B', text_en: 'No problem at all! Have a safe trip.', text_pt: 'Sem problema algum! Tenha uma boa viagem.' },
        ],
        warmup_vocab: [
          { word: 'nearest', translation_pt: 'mais próximo(a)', context_en: 'Where is the nearest subway station?' },
          { word: 'go straight', translation_pt: 'seguir reto', context_en: 'Go straight for two blocks.' },
          { word: 'turn left', translation_pt: 'virar à esquerda', context_en: 'Turn left at the big bank.' },
        ],
        quiz: [
          {
            question_en: 'How many blocks should Anna walk straight?',
            options: ['One', 'Two', 'Three', 'Five'],
            correct_index: 1,
            explanation_pt: 'David orienta: "Go straight for two blocks."',
          },
          {
            question_en: 'What color is the subway sign?',
            options: ['Red', 'Green', 'Blue', 'Yellow'],
            correct_index: 2,
            explanation_pt: 'David diz: "You will see a blue sign."',
          },
        ],
        discussion_prompt: 'Explain how to get from your house to the nearest supermarket in English.',
      },
      {
        id: 'a1-quick-call',
        title: 'Quick Call with a Client',
        title_pt: 'Ligação rápida com cliente',
        durationLabel: '~2 min',
        summary_pt: 'Como atender, perguntar como a pessoa está e confirmar um horário simples por telefone.',
        lines: [
          { speaker: 'Daniel', role: 'A', text_en: 'Hello, this is Daniel speaking.', text_pt: 'Alô, aqui é o Daniel falando.' },
          { speaker: 'Emily', role: 'B', text_en: 'Hi Daniel, this is Emily from Bright Tech. How are you?', text_pt: 'Oi Daniel, aqui é a Emily da Bright Tech. Como você está?' },
          { speaker: 'Daniel', role: 'A', text_en: 'Hi Emily! I am doing great, thanks. How about you?', text_pt: 'Oi Emily! Estou ótimo, obrigado. E você?' },
          { speaker: 'Emily', role: 'B', text_en: 'Pretty good! I am calling to confirm our meeting tomorrow.', text_pt: 'Tudo ótimo! Estou ligando para confirmar nossa reunião amanhã.' },
          { speaker: 'Daniel', role: 'A', text_en: 'Yes, tomorrow at ten a.m., right?', text_pt: 'Sim, amanhã às dez da manhã, certo?' },
          { speaker: 'Emily', role: 'B', text_en: 'Could we move it to eleven a.m. instead?', text_pt: 'Poderíamos mudar para as onze da manhã?' },
          { speaker: 'Daniel', role: 'A', text_en: 'Let me check my calendar. Yes, eleven a.m. works for me.', text_pt: 'Deixa eu checar minha agenda. Sim, onze da manhã funciona para mim.' },
          { speaker: 'Emily', role: 'B', text_en: 'Perfect! I will send you a new link by email.', text_pt: 'Perfeito! Vou te enviar um novo link por e-mail.' },
          { speaker: 'Daniel', role: 'A', text_en: 'Sounds good. Talk to you tomorrow!', text_pt: 'Combinado. Falo com você amanhã!' },
        ],
        warmup_vocab: [
          { word: 'this is ... speaking', translation_pt: 'aqui é ... falando', context_en: 'Hello, this is Daniel speaking.' },
          { word: 'works for me', translation_pt: 'funciona para mim', context_en: 'Eleven a.m. works for me.' },
          { word: 'sounds good', translation_pt: 'combinado / parece ótimo', context_en: 'Sounds good. Talk to you tomorrow!' },
        ],
        quiz: [
          {
            question_en: 'What new time does Emily suggest?',
            options: ['9 a.m.', '10 a.m.', '11 a.m.', '2 p.m.'],
            correct_index: 2,
            explanation_pt: 'Ela pergunta: "Could we move it to eleven a.m. instead?"',
          },
          {
            question_en: 'How will Emily send the new meeting link?',
            options: ['By text', 'By email', 'In person', 'By letter'],
            correct_index: 1,
            explanation_pt: 'Ela diz: "I will send you a new link by email."',
          },
        ],
        discussion_prompt: 'Practice rescheduling a short call to a new time with the AI Tutor.',
      },
      {
        id: 'a1-weekend-plans',
        title: 'Weekend Plans',
        title_pt: 'Planos para o fim de semana',
        durationLabel: '~2 min',
        summary_pt: 'Conversa leve sobre descanso, comida favorita e atividades no sábado e domingo.',
        lines: [
          { speaker: 'Chris', role: 'A', text_en: 'Hey! It is finally Friday. Any plans for the weekend?', text_pt: 'Ei! Finalmente sexta-feira. Algum plano para o fim de semana?' },
          { speaker: 'Nina', role: 'B', text_en: 'On Saturday morning, I want to sleep late and make pancakes.', text_pt: 'No sábado de manhã, quero dormir até tarde e fazer panquecas.' },
          { speaker: 'Chris', role: 'A', text_en: 'That sounds relaxing! Are you going out at night?', text_pt: 'Parece bem relaxante! Você vai sair à noite?' },
          { speaker: 'Nina', role: 'B', text_en: 'Yes, I am having dinner with my family at a new Italian place.', text_pt: 'Sim, vou jantar com minha família em um restaurante italiano novo.' },
          { speaker: 'Chris', role: 'A', text_en: 'Oh, I love Italian food! What about Sunday?', text_pt: 'Ah, eu amo comida italiana! E no domingo?' },
          { speaker: 'Nina', role: 'B', text_en: 'On Sunday I usually go to the park and practice English.', text_pt: 'No domingo eu geralmente vou ao parque e pratico inglês.' },
          { speaker: 'Chris', role: 'A', text_en: 'Nice! I am going to watch the game with friends.', text_pt: 'Legal! Eu vou assistir ao jogo com uns amigos.' },
          { speaker: 'Nina', role: 'B', text_en: 'Have fun! See you on Monday.', text_pt: 'Divirta-se! Te vejo na segunda.' },
        ],
        warmup_vocab: [
          { word: 'sleep late', translation_pt: 'dormir até tarde', context_en: 'On Saturday I want to sleep late.' },
          { word: 'sounds relaxing', translation_pt: 'parece relaxante', context_en: 'That sounds relaxing!' },
          { word: 'see you on Monday', translation_pt: 'te vejo na segunda', context_en: 'Have fun! See you on Monday.' },
        ],
        quiz: [
          {
            question_en: 'Where is Nina having dinner on Saturday night?',
            options: ['At home', 'At an Italian restaurant', 'At the office', 'At the park'],
            correct_index: 1,
            explanation_pt: 'Nina diz: "at a new Italian place."',
          },
          {
            question_en: 'What does Nina usually do on Sunday?',
            options: ['Watches TV', 'Visits clients', 'Goes to the park and practices English', 'Sleeps all day'],
            correct_index: 2,
            explanation_pt: 'Ela conta que vai ao parque e pratica inglês.',
          },
        ],
        discussion_prompt: 'What are your plans for next weekend? Tell the Tutor in English.',
      },
      {
        id: 'a1-airport-gate',
        title: 'At the Airport Gate',
        title_pt: 'No portão de embarque',
        durationLabel: '~2 min',
        summary_pt: 'Check rápido de cartão de embarque, horário de voo e lugar da bagagem.',
        lines: [
          { speaker: 'Agent', role: 'A', text_en: 'Good morning! May I see your boarding pass and ID?', text_pt: 'Bom dia! Posso ver seu cartão de embarque e documento?' },
          { speaker: 'Julia', role: 'B', text_en: 'Here they are. Is the flight on time?', text_pt: 'Aqui estão. O voo está no horário?' },
          { speaker: 'Agent', role: 'A', text_en: 'Yes, we start boarding in fifteen minutes at gate B4.', text_pt: 'Sim, começamos o embarque em quinze minutos no portão B4.' },
          { speaker: 'Julia', role: 'B', text_en: 'Can I take this small backpack on the plane?', text_pt: 'Posso levar esta mochila pequena no avião?' },
          { speaker: 'Agent', role: 'A', text_en: 'Yes, it fits under the seat in front of you.', text_pt: 'Sim, ela cabe embaixo do assento à sua frente.' },
          { speaker: 'Julia', role: 'B', text_en: 'Where is the nearest restroom before I board?', text_pt: 'Onde fica o banheiro mais próximo antes de embarcar?' },
          { speaker: 'Agent', role: 'A', text_en: 'Right next to the coffee shop on your right.', text_pt: 'Logo ao lado da cafeteria à sua direita.' },
          { speaker: 'Julia', role: 'B', text_en: 'Thank you! Have a good morning.', text_pt: 'Obrigada! Tenha uma boa manhã.' },
        ],
        warmup_vocab: [
          { word: 'on time', translation_pt: 'no horário', context_en: 'Is the flight on time?' },
          { word: 'boarding pass', translation_pt: 'cartão de embarque', context_en: 'May I see your boarding pass?' },
          { word: 'restroom', translation_pt: 'banheiro (público)', context_en: 'Where is the nearest restroom?' },
        ],
        quiz: [
          {
            question_en: 'Which gate does Julia’s flight use?',
            options: ['A2', 'B4', 'C1', 'D6'],
            correct_index: 1,
            explanation_pt: 'O agente diz: "at gate B4."',
          },
          {
            question_en: 'Where will Julia’s backpack go?',
            options: ['In checked luggage', 'Under the seat', 'At the gate', 'With the agent'],
            correct_index: 1,
            explanation_pt: 'Ele confirma: "it fits under the seat in front of you."',
          },
        ],
        discussion_prompt: 'Practice asking an airport agent about your gate, flight time, and luggage.',
      },
      {
        id: 'a1-talking-family',
        title: 'Talking About Family',
        title_pt: 'Falando sobre família',
        durationLabel: '~2 min',
        summary_pt: 'Versão americana, limpa e sem anúncios para falar sobre família, irmãos e encontros de fim de ano.',
        lines: [
          { speaker: 'Rachel', role: 'A', text_en: 'Do you have a big family, Tom?', text_pt: 'Você tem uma família grande, Tom?' },
          { speaker: 'Tom', role: 'B', text_en: 'Not too big. I have one older brother and one younger sister.', text_pt: 'Não muito grande. Tenho um irmão mais velho e uma irmã mais nova.' },
          { speaker: 'Rachel', role: 'A', text_en: 'That is nice! Do they live near you?', text_pt: 'Que legal! Eles moram perto de você?' },
          { speaker: 'Tom', role: 'B', text_en: 'My sister lives in the same city, but my brother lives far away.', text_pt: 'Minha irmã mora na mesma cidade, mas meu irmão mora longe.' },
          { speaker: 'Rachel', role: 'A', text_en: 'Do you all get together on holidays?', text_pt: 'Vocês todos se reúnem nos feriados?' },
          { speaker: 'Tom', role: 'B', text_en: 'Yes! Every December we have a big dinner at my parents’ house.', text_pt: 'Sim! Todo dezembro fazemos um grande jantar na casa dos meus pais.' },
          { speaker: 'Rachel', role: 'A', text_en: 'Who usually cooks the food?', text_pt: 'Quem geralmente cozinha?' },
          { speaker: 'Tom', role: 'B', text_en: 'My mom makes the main dish, and I always bring dessert!', text_pt: 'Minha mãe faz o prato principal e eu sempre levo a sobremesa!' },
        ],
        warmup_vocab: [
          { word: 'get together', translation_pt: 'se reunir / encontrar', context_en: 'Do you all get together on holidays?' },
          { word: 'far away', translation_pt: 'longe', context_en: 'My brother lives far away.' },
          { word: 'dessert', translation_pt: 'sobremesa', context_en: 'I always bring dessert to dinner.' },
        ],
        quiz: [
          {
            question_en: 'How many siblings does Tom have?',
            options: ['None', 'One', 'Two', 'Three'],
            correct_index: 2,
            explanation_pt: 'Ele tem um irmão mais velho e uma irmã mais nova (dois no total).',
          },
          {
            question_en: 'What does Tom always bring to the family dinner?',
            options: ['Drinks', 'The main dish', 'Dessert', 'Salad'],
            correct_index: 2,
            explanation_pt: 'Tom diz: "I always bring dessert!"',
          },
        ],
        discussion_prompt: 'Tell the Tutor about your family and how you celebrate holidays together.',
      },
    ],
  },
  {
    id: 'jvx-a2-dialogues',
    cefr_level: 'A2',
    title: 'JVX Business & Travel Dialogues',
    subtitle_pt: '6 diálogos profissionais e de viagem',
    description_pt:
      'Situações práticas de reuniões, prazos, networking e aeroporto em Inglês Americano natural, com tradução sincronizada frase a frase.',
    accent: 'American',
    episodes: [
      {
        id: 'a2-schedule-meeting',
        title: 'Scheduling a Meeting',
        title_pt: 'Agendando uma reunião',
        durationLabel: '~2 min',
        summary_pt: 'Combine dia, horário, fuso horário e link de videochamada com naturalidade.',
        lines: [
          { speaker: 'Kevin', role: 'A', text_en: 'Hi Laura, thanks for making time to chat today.', text_pt: 'Oi Laura, obrigado por arranjar tempo para conversar hoje.' },
          { speaker: 'Laura', role: 'B', text_en: 'Of course! I wanted to check our schedule for next week.', text_pt: 'Claro! Eu queria verificar nossa agenda para a próxima semana.' },
          { speaker: 'Kevin', role: 'A', text_en: 'Does Tuesday afternoon work for your team?', text_pt: 'Terça à tarde funciona para sua equipe?' },
          { speaker: 'Laura', role: 'B', text_en: 'Tuesday is a bit tight. How about Wednesday at two p.m.?', text_pt: 'Terça está um pouco apertado. Que tal quarta às 14h?' },
          { speaker: 'Kevin', role: 'A', text_en: 'Wait, are we talking Eastern Time or Brazil time?', text_pt: 'Espera, estamos falando do horário da costa leste ou do Brasil?' },
          { speaker: 'Laura', role: 'B', text_en: 'Good catch! Let us say two p.m. New York time.', text_pt: 'Boa observação! Vamos dizer 14h horário de Nova York.' },
          { speaker: 'Kevin', role: 'A', text_en: 'That works perfectly on my end. I will send the invite right away.', text_pt: 'Funciona perfeitamente para mim. Vou enviar o convite agora mesmo.' },
          { speaker: 'Laura', role: 'B', text_en: 'Great! Please add the agenda points so everyone can prepare.', text_pt: 'Ótimo! Por favor, coloque os tópicos da pauta para todos se prepararem.' },
          { speaker: 'Kevin', role: 'A', text_en: 'Will do. Looking forward to speaking with everyone on Wednesday!', text_pt: 'Pode deixar. Aguardo falar com todos na quarta!' },
        ],
        warmup_vocab: [
          { word: 'a bit tight', translation_pt: 'um pouco apertado', context_en: 'Tuesday is a bit tight for me.' },
          { word: 'good catch', translation_pt: 'boa observação', context_en: 'Good catch about the time zone!' },
          { word: 'on my end', translation_pt: 'do meu lado', context_en: 'That works perfectly on my end.' },
        ],
        quiz: [
          {
            question_en: 'Which day do Kevin and Laura choose?',
            options: ['Monday', 'Tuesday', 'Wednesday', 'Friday'],
            correct_index: 2,
            explanation_pt: 'Eles fecham na quarta-feira às 14h (horário de Nova York).',
          },
          {
            question_en: 'What does Laura ask Kevin to include in the invite?',
            options: ['The budget', 'The agenda points', 'Her phone number', 'A video recording'],
            correct_index: 1,
            explanation_pt: 'Ela pede: "Please add the agenda points so everyone can prepare."',
          },
        ],
        discussion_prompt: 'Practice scheduling a video call across different time zones.',
      },
      {
        id: 'a2-project-deadline',
        title: 'Project Deadline Update',
        title_pt: 'Alinhando prazos de projeto',
        durationLabel: '~2 min',
        summary_pt: 'Como avisar sobre status, pedir um pequeno prazo extra e manter o cliente confiante.',
        lines: [
          { speaker: 'Amanda', role: 'A', text_en: 'Hey Chris, do you have a quick update on the new website?', text_pt: 'Ei Chris, você tem uma atualização rápida sobre o novo site?' },
          { speaker: 'Chris', role: 'B', text_en: 'Yes! Almost everything is on track. The design is already approved.', text_pt: 'Sim! Quase tudo está no prazo. O design já foi aprovado.' },
          { speaker: 'Amanda', role: 'A', text_en: 'Awesome. Can we still launch it by Friday?', text_pt: 'Incrível. Ainda conseguimos lançar até sexta-feira?' },
          { speaker: 'Chris', role: 'B', text_en: 'To be honest, we need one extra day to finish testing the payments.', text_pt: 'Para ser sincero, precisamos de um dia extra para terminar os testes de pagamento.' },
          { speaker: 'Amanda', role: 'A', text_en: 'I see. Safety first! So Monday morning would be realistic?', text_pt: 'Entendi. Segurança em primeiro lugar! Então segunda de manhã é realista?' },
          { speaker: 'Chris', role: 'B', text_en: 'Yes, by Monday at ten a.m. everything will be live and double-checked.', text_pt: 'Sim, até segunda às 10h tudo estará no ar e conferido duas vezes.' },
          { speaker: 'Amanda', role: 'A', text_en: 'Great. I will let the client know right now so there are no surprises.', text_pt: 'Ótimo. Vou avisar o cliente agora mesmo para não haver surpresas.' },
          { speaker: 'Chris', role: 'B', text_en: 'Thanks for understanding! I will send you a summary by the end of the day.', text_pt: 'Obrigado por entender! Te mando um resumo até o fim do dia.' },
        ],
        warmup_vocab: [
          { word: 'on track', translation_pt: 'no prazo / no ritmo', context_en: 'Almost everything is on track.' },
          { word: 'double-checked', translation_pt: 'conferido duas vezes', context_en: 'Everything will be live and double-checked.' },
          { word: 'by the end of the day', translation_pt: 'até o fim do dia', context_en: 'I will send you a summary by the end of the day.' },
        ],
        quiz: [
          {
            question_en: 'Why do they need one extra day?',
            options: ['Design is missing', 'Payment testing needs to finish', 'Team is on vacation', 'Server crashed'],
            correct_index: 1,
            explanation_pt: 'Chris explica: "we need one extra day to finish testing the payments."',
          },
          {
            question_en: 'When will the website go live?',
            options: ['Friday night', 'Saturday', 'Monday at 10 a.m.', 'Next Wednesday'],
            correct_index: 2,
            explanation_pt: 'Eles combinam: "by Monday at ten a.m."',
          },
        ],
        discussion_prompt: 'Practice telling a client that a deadline needs one extra day to ensure quality.',
      },
      {
        id: 'a2-networking-event',
        title: 'Networking at a Tech Event',
        title_pt: 'Networking em evento de tecnologia',
        durationLabel: '~2 min',
        summary_pt: 'Como puxar assunto, explicar sua empresa em 1 frase e trocar contato.',
        lines: [
          { speaker: 'Mike', role: 'A', text_en: 'Great presentation, right? Are you enjoying the conference?', text_pt: 'Ótima apresentação, né? Está gostando da conferência?' },
          { speaker: 'Sofia', role: 'B', text_en: 'Yeah, it is fantastic! I learned a lot about AI tools today.', text_pt: 'Sim, está fantástica! Aprendi muito sobre ferramentas de IA hoje.' },
          { speaker: 'Mike', role: 'A', text_en: 'By the way, I am Mike. What kind of work do you do?', text_pt: 'A propósito, sou o Mike. Com que tipo de trabalho você atua?' },
          { speaker: 'Sofia', role: 'B', text_en: 'Nice to meet you, Mike! I run a small software company based in Austin.', text_pt: 'Prazer, Mike! Eu dirijo uma pequena empresa de software sediada em Austin.' },
          { speaker: 'Mike', role: 'A', text_en: 'Oh really? We help companies automate customer support. Maybe we should connect!', text_pt: 'Sério? Ajudamos empresas a automatizar atendimento. Talvez devêssemos nos conectar!' },
          { speaker: 'Sofia', role: 'B', text_en: 'Definitely! Here is my LinkedIn QR code. Let us grab a coffee next week.', text_pt: 'Com certeza! Aqui está meu QR code do LinkedIn. Vamos tomar um café semana que vem.' },
          { speaker: 'Mike', role: 'A', text_en: 'Sounds great! I will message you tomorrow morning.', text_pt: 'Parece ótimo! Te mando mensagem amanhã de manhã.' },
        ],
        warmup_vocab: [
          { word: 'by the way', translation_pt: 'a propósito', context_en: 'By the way, I am Mike.' },
          { word: 'run a company', translation_pt: 'dirigir uma empresa', context_en: 'I run a small software company.' },
          { word: 'grab a coffee', translation_pt: 'tomar um café rápido', context_en: 'Let us grab a coffee next week.' },
        ],
        quiz: [
          {
            question_en: 'Where is Sofia’s company based?',
            options: ['Miami', 'Austin', 'Seattle', 'New York'],
            correct_index: 1,
            explanation_pt: 'Sofia diz: "based in Austin."',
          },
          {
            question_en: 'How do they decide to stay in touch?',
            options: ['By fax', 'LinkedIn QR code', 'Sending a letter', 'Phone booth'],
            correct_index: 1,
            explanation_pt: 'Ela mostra o QR code do LinkedIn.',
          },
        ],
        discussion_prompt: 'Describe your business or job in 2 short sentences like you are at a networking event.',
      },
      {
        id: 'a2-flight-delay',
        title: 'Flight Delay Help',
        title_pt: 'Resolvendo atraso de voo',
        durationLabel: '~2 min',
        summary_pt: 'Peça opções de remarcação e confirmação de bagagem sem entrar em pânico.',
        lines: [
          { speaker: 'Carlos', role: 'A', text_en: 'Excuse me, the screen says my flight to Chicago is delayed by three hours.', text_pt: 'Com licença, o painel diz que meu voo para Chicago atrasou três horas.' },
          { speaker: 'Agent', role: 'B', text_en: 'I am really sorry about that. There is heavy weather near Chicago today.', text_pt: 'Sinto muito por isso. O tempo está bem fechado perto de Chicago hoje.' },
          { speaker: 'Carlos', role: 'A', text_en: 'I have a connecting flight there. Will I miss it?', text_pt: 'Tenho um voo de conexão lá. Vou perdê-lo?' },
          { speaker: 'Agent', role: 'B', text_en: 'Yes, unfortunately. Let me put you on an earlier partner flight free of charge.', text_pt: 'Sim, infelizmente. Vou te colocar em um voo parceiro mais cedo sem custo extra.' },
          { speaker: 'Carlos', role: 'A', text_en: 'Oh, thank you! What about my checked bag?', text_pt: 'Ah, obrigado! E quanto à minha mala despachada?' },
          { speaker: 'Agent', role: 'B', text_en: 'We will automatically transfer it to the new flight. Here is your new boarding pass.', text_pt: 'Nós a transferiremos automaticamente. Aqui está seu novo cartão de embarque.' },
          { speaker: 'Carlos', role: 'A', text_en: 'That takes a huge weight off my mind. Thanks a lot!', text_pt: 'Isso tira um peso enorme da minha cabeça. Muito obrigado!' },
        ],
        warmup_vocab: [
          { word: 'connecting flight', translation_pt: 'voo de conexão', context_en: 'I have a connecting flight in Chicago.' },
          { word: 'free of charge', translation_pt: 'sem custo extra', context_en: 'We can rebook you free of charge.' },
          { word: 'checked bag', translation_pt: 'mala despachada', context_en: 'What about my checked bag?' },
        ],
        quiz: [
          {
            question_en: 'Why is the flight delayed?',
            options: ['Pilot is late', 'Heavy weather', 'No fuel', 'Wrong gate'],
            correct_index: 1,
            explanation_pt: 'A causa é o mau tempo ("heavy weather near Chicago").',
          },
          {
            question_en: 'Does Carlos have to pay for the new flight?',
            options: ['Yes, $100', 'Yes, half price', 'No, it is free of charge', 'Only for his bag'],
            correct_index: 2,
            explanation_pt: 'O agente diz: "free of charge."',
          },
        ],
        discussion_prompt: 'Practice asking an airline agent for help when your flight is delayed.',
      },
      {
        id: 'a2-client-feedback',
        title: 'Client Feedback Call',
        title_pt: 'Ligação de feedback com cliente',
        durationLabel: '~2 min',
        summary_pt: 'Aprenda a ouvir sugestões do cliente, anotar melhorias e agradecer de forma profissional.',
        lines: [
          { speaker: 'Elena', role: 'A', text_en: 'Overall, our team really likes the new dashboard you built.', text_pt: 'No geral, nossa equipe gostou muito do novo painel que vocês construíram.' },
          { speaker: 'Bruno', role: 'B', text_en: 'That is awesome to hear! Was there anything that felt confusing?', text_pt: 'Que ótimo ouvir isso! Teve alguma coisa que pareceu confusa?' },
          { speaker: 'Elena', role: 'A', text_en: 'Just one thing: the report button is a bit hard to find on mobile.', text_pt: 'Só uma coisa: o botão de relatório é um pouco difícil de achar no celular.' },
          { speaker: 'Bruno', role: 'B', text_en: 'Got it, I appreciate you pointing that out. We can move it right to the top.', text_pt: 'Entendi, agradeço por apontar isso. Podemos movê-lo direto para o topo.' },
          { speaker: 'Elena', role: 'A', text_en: 'That would make a huge difference for our sales team.', text_pt: 'Isso faria uma diferença enorme para nossa equipe de vendas.' },
          { speaker: 'Bruno', role: 'B', text_en: 'We will update it this week and send you a quick preview to test.', text_pt: 'Vamos atualizar esta semana e te enviar uma prévia rápida para testar.' },
        ],
        warmup_vocab: [
          { word: 'overall', translation_pt: 'no geral', context_en: 'Overall, our team really likes the app.' },
          { word: 'pointing that out', translation_pt: 'apontar isso', context_en: 'I appreciate you pointing that out.' },
          { word: 'make a huge difference', translation_pt: 'fazer uma diferença enorme', context_en: 'That would make a huge difference.' },
        ],
        quiz: [
          {
            question_en: 'What did Elena find hard to do on mobile?',
            options: ['Log in', 'Find the report button', 'Send emails', 'Play audio'],
            correct_index: 1,
            explanation_pt: 'Ela disse: "the report button is a bit hard to find on mobile."',
          },
          {
            question_en: 'When will Bruno update it?',
            options: ['Today', 'This week', 'Next month', 'Next year'],
            correct_index: 1,
            explanation_pt: 'Ele confirma: "We will update it this week."',
          },
        ],
        discussion_prompt: 'Respond politely to a client asking for a small change in your product.',
      },
      {
        id: 'a2-client-dinner',
        title: 'Dinner with a Client',
        title_pt: 'Jantar de negócios',
        durationLabel: '~2 min',
        summary_pt: 'Quebre o gelo em um jantar profissional e faça recomendações com educação.',
        lines: [
          { speaker: 'Greg', role: 'A', text_en: 'Thanks for inviting me out. This restaurant has a great atmosphere.', text_pt: 'Obrigado por me convidar. Este restaurante tem um ótimo ambiente.' },
          { speaker: 'Camila', role: 'B', text_en: 'My pleasure! The grilled salmon here is really popular.', text_pt: 'Por nada! O salmão grelhado aqui é muito famoso.' },
          { speaker: 'Greg', role: 'A', text_en: 'I might try that. So how long have you been working with international clients?', text_pt: 'Acho que vou experimentar. Há quanto tempo você trabalha com clientes internacionais?' },
          { speaker: 'Camila', role: 'B', text_en: 'About five years now. Every project teaches us something new.', text_pt: 'Cerca de cinco anos já. Cada projeto nos ensina algo novo.' },
          { speaker: 'Greg', role: 'A', text_en: 'I agree. Here is to a great partnership ahead!', text_pt: 'Concordo. Um brinde a uma ótima parceria pela frente!' },
          { speaker: 'Camila', role: 'B', text_en: 'Cheers! Let us order and enjoy the evening.', text_pt: 'Saúde! Vamos fazer o pedido e aproveitar a noite.' },
        ],
        warmup_vocab: [
          { word: 'atmosphere', translation_pt: 'ambiente / clima', context_en: 'This restaurant has a great atmosphere.' },
          { word: 'my pleasure', translation_pt: 'por nada / foi um prazer', context_en: 'My pleasure! Glad you could come.' },
          { word: 'partnership', translation_pt: 'parceria', context_en: 'Here is to a great partnership ahead!' },
        ],
        quiz: [
          {
            question_en: 'Which dish does Camila recommend?',
            options: ['Steak', 'Pasta', 'Grilled salmon', 'Caesar salad'],
            correct_index: 2,
            explanation_pt: 'Ela indica "the grilled salmon."',
          },
          {
            question_en: 'How long has Camila worked with international clients?',
            options: ['Two years', 'Five years', 'Ten years', 'Six months'],
            correct_index: 1,
            explanation_pt: 'Camila responde: "About five years now."',
          },
        ],
        discussion_prompt: 'Start friendly small talk with a business partner at dinner.',
      },
    ],
  },
  {
    id: 'jvx-b1-dialogues',
    cefr_level: 'B1',
    title: 'JVX Real-World Conversations',
    subtitle_pt: '4 conversas em ritmo intermediário americano',
    description_pt:
      'Diálogos com opinião, argumentação e expressões idiomáticas do dia a dia americano, sem cortes ou propaganda e com legenda bilíngue em 1 toque.',
    accent: 'American',
    episodes: [
      {
        id: 'b1-remote-work',
        title: 'Remote Work Productivity',
        title_pt: 'Produtividade no trabalho remoto',
        durationLabel: '~3 min',
        summary_pt: 'Discuta vantagens, distrações e rituais para render bem trabalhando de casa.',
        lines: [
          { speaker: 'Jordan', role: 'A', text_en: 'Do you think you get more done working from home or from the office?', text_pt: 'Você acha que rende mais trabalhando de casa ou do escritório?' },
          { speaker: 'Pat', role: 'B', text_en: 'Honestly, it depends on the task. For deep focus, home wins hands down.', text_pt: 'Honestamente, depende da tarefa. Para foco profundo, casa ganha de lavada.' },
          { speaker: 'Jordan', role: 'A', text_en: 'Same here! Whenever I go to the office, half my day disappears in random chats.', text_pt: 'Comigo também! Quando vou ao escritório, metade do dia some em conversas aleatórias.' },
          { speaker: 'Pat', role: 'B', text_en: 'Right, though I still miss brainstorming in person when we launch a big feature.', text_pt: 'Verdade, embora eu ainda sinta falta de trocar ideias pessoalmente em lançamentos grandes.' },
          { speaker: 'Jordan', role: 'A', text_en: 'What is your trick to actually switch off at the end of the day?', text_pt: 'Qual é o seu truque para realmente desligar no fim do dia?' },
          { speaker: 'Pat', role: 'B', text_en: 'I literally close my laptop, put it in a drawer, and go for a quick walk outside.', text_pt: 'Eu literalmente fecho o notebook, coloco numa gaveta e faço uma caminhada rápida lá fora.' },
          { speaker: 'Jordan', role: 'A', text_en: 'That creates a clear boundary. I definitely need to start doing that!', text_pt: 'Isso cria um limite claro. Definitivamente preciso começar a fazer isso!' },
        ],
        warmup_vocab: [
          { word: 'hands down', translation_pt: 'de lavada / sem dúvida', context_en: 'For deep focus, home wins hands down.' },
          { word: 'switch off', translation_pt: 'desligar a mente do trabalho', context_en: 'How do you switch off at the end of the day?' },
          { word: 'clear boundary', translation_pt: 'limite claro', context_en: 'A walk creates a clear boundary after work.' },
        ],
        quiz: [
          {
            question_en: 'What does Pat miss about the office?',
            options: ['Free snacks', 'Traffic', 'Brainstorming in person', 'Paper documents'],
            correct_index: 2,
            explanation_pt: 'Pat diz: "I still miss brainstorming in person."',
          },
          {
            question_en: 'How does Pat end the workday?',
            options: ['Checks emails in bed', 'Closes the laptop and walks outside', 'Calls the boss', 'Watches TV immediately'],
            correct_index: 1,
            explanation_pt: 'Ele fecha o notebook, guarda numa gaveta e sai para caminhar.',
          },
        ],
        discussion_prompt: 'Do you prefer remote, hybrid, or office work? Explain your reasons.',
      },
      {
        id: 'b1-negotiating-proposal',
        title: 'Negotiating a Proposal',
        title_pt: 'Negociando uma proposta',
        durationLabel: '~3 min',
        summary_pt: 'Como defender valor, ajustar escopo e fechar um acordo bom para os dois lados.',
        lines: [
          { speaker: 'Derek', role: 'A', text_en: 'We really like your proposal, but the initial price is slightly above our budget.', text_pt: 'Gostamos muito da proposta, mas o valor inicial está um pouco acima do orçamento.' },
          { speaker: 'Maya', role: 'B', text_en: 'I totally understand. What budget range did you have in mind?', text_pt: 'Entendo totalmente. Qual faixa de orçamento você tinha em mente?' },
          { speaker: 'Derek', role: 'A', text_en: 'We were hoping to stay around ten percent lower for the first quarter.', text_pt: 'Esperávamos ficar cerca de dez por cento abaixo no primeiro trimestre.' },
          { speaker: 'Maya', role: 'B', text_en: 'If we launch in two phases instead of one, we can hit that exact number without cutting quality.', text_pt: 'Se lançarmos em duas fases em vez de uma, chegamos a esse valor sem cortar qualidade.' },
          { speaker: 'Derek', role: 'A', text_en: 'That sounds fair! What would be included in phase one?', text_pt: 'Parece justo! O que estaria incluído na fase um?' },
          { speaker: 'Maya', role: 'B', text_en: 'All core features your team needs daily, and we add advanced analytics in phase two.', text_pt: 'Todos os recursos principais do dia a dia, e adicionamos análises avançadas na fase dois.' },
        ],
        warmup_vocab: [
          { word: 'above our budget', translation_pt: 'acima do nosso orçamento', context_en: 'The initial price is slightly above our budget.' },
          { word: 'have in mind', translation_pt: 'ter em mente', context_en: 'What budget range did you have in mind?' },
          { word: 'without cutting quality', translation_pt: 'sem cortar qualidade', context_en: 'We can hit that number without cutting quality.' },
        ],
        quiz: [
          {
            question_en: 'How does Maya solve the budget difference?',
            options: ['Refuses the deal', 'Splits launch into two phases', 'Removes customer support', 'Doubles the price'],
            correct_index: 1,
            explanation_pt: 'Ela propõe lançar em duas fases ("in two phases").',
          },
        ],
        discussion_prompt: 'Practice negotiating a discount or phased plan with a client.',
      },
      {
        id: 'b1-living-abroad',
        title: 'Living Abroad Tips',
        title_pt: 'Dicas de quem mora fora',
        durationLabel: '~3 min',
        summary_pt: 'Aprenda a falar sobre choque cultural, idioma no dia a dia e adaptação em outro país.',
        lines: [
          { speaker: 'Lucas', role: 'A', text_en: 'What surprised you the most when you first moved to Europe?', text_pt: 'O que mais te surpreendeu quando você se mudou para a Europa?' },
          { speaker: 'Claire', role: 'B', text_en: 'Definitely how relaxed meal times are. Nobody rushes through lunch like back home.', text_pt: 'Com certeza como as refeições são tranquilas. Ninguém almoça correndo.' },
          { speaker: 'Lucas', role: 'A', text_en: 'And how did you build confidence speaking a second language every day?', text_pt: 'E como você ganhou confiança falando um segundo idioma todo dia?' },
          { speaker: 'Claire', role: 'B', text_en: 'I stopped trying to sound perfect. Once I focused on just communicating, everything clicked.', text_pt: 'Parei de tentar soar perfeita. Quando foquei apenas em me comunicar, tudo destravou.' },
          { speaker: 'Lucas', role: 'A', text_en: 'That is such a great reminder for anyone learning English too.', text_pt: 'Esse é um lembrete ótimo para quem está aprendendo inglês também.' },
        ],
        warmup_vocab: [
          { word: 'rushes through', translation_pt: 'faz às pressas', context_en: 'Nobody rushes through lunch.' },
          { word: 'everything clicked', translation_pt: 'tudo fez sentido / destravou', context_en: 'Once I stopped worrying, everything clicked.' },
        ],
        quiz: [
          {
            question_en: 'What helped Claire gain confidence in a second language?',
            options: ['Memorizing a dictionary', 'Focusing on communicating instead of perfection', 'Not talking to natives', 'Taking only written tests'],
            correct_index: 1,
            explanation_pt: 'Ela parou de buscar perfeição e focou em se comunicar.',
          },
        ],
        discussion_prompt: 'What would be the biggest cultural difference if you lived abroad?',
      },
      {
        id: 'b1-tough-questions',
        title: 'Handling Tough Questions',
        title_pt: 'Respondendo perguntas difíceis',
        durationLabel: '~3 min',
        summary_pt: 'Estratégias naturais para ganhar tempo ao pensar e responder perguntas complexas sem travar.',
        lines: [
          { speaker: 'Sam', role: 'A', text_en: 'I always freeze when someone asks me a hard question in English during a call.', text_pt: 'Eu sempre travo quando alguém faz uma pergunta difícil em inglês numa call.' },
          { speaker: 'Olivia', role: 'B', text_en: 'You just need a couple of natural pause phrases to buy yourself two seconds to think.', text_pt: 'Você só precisa de umas frases naturais de pausa para ganhar dois segundos para pensar.' },
          { speaker: 'Sam', role: 'A', text_en: 'Like what? I usually just stay silent and feel awkward.', text_pt: 'Tipo o quê? Eu geralmente fico em silêncio e me sinto sem jeito.' },
          { speaker: 'Olivia', role: 'B', text_en: 'Try saying: "That is a great question, let me think about the best way to put it."', text_pt: 'Tente dizer: "Ótima pergunta, deixa eu pensar na melhor forma de explicar isso."' },
          { speaker: 'Sam', role: 'A', text_en: 'Oh, that sounds super calm and professional! I am writing that down right now.', text_pt: 'Nossa, isso soa super calmo e profissional! Estou anotando isso agora.' },
        ],
        warmup_vocab: [
          { word: 'buy yourself time', translation_pt: 'ganhar tempo para pensar', context_en: 'Pause phrases buy yourself a few seconds to think.' },
          { word: 'best way to put it', translation_pt: 'melhor forma de dizer isso', context_en: 'Let me think about the best way to put it.' },
        ],
        quiz: [
          {
            question_en: 'What is Olivia’s tip for hard questions in English?',
            options: ['Hang up the call', 'Use natural pause phrases to think', 'Speak faster', 'Switch topics immediately'],
            correct_index: 1,
            explanation_pt: 'Ela recomenda usar frases naturais de pausa para ganhar tempo.',
          },
        ],
        discussion_prompt: 'Practice answering a tough work question using one pause phrase.',
      },
    ],
  },
];
