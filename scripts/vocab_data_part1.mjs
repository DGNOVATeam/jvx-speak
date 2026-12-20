// Categorias 1 a 13 (Base do PDF 2000 Palavras + complementos Oxford/Longman 3000)
// Formato de cada linha: "word|part_of_speech|cefr|translation_pt"
export const PART1_CATEGORIES = [
  {
    order_index: 1,
    slug: 'palavras-funcionais-essenciais',
    title: 'Palavras Funcionais Essenciais',
    description: 'Artigos, pronomes, auxiliares e modais que aparecem em quase toda frase do inglês.',
    icon_name: 'Layers',
    source_origin: 'pdf_core',
    cefr_range: 'A1-A2',
    entries: `
the|art|A1|o, a, os, as
a|art|A1|um, uma
an|art|A1|um, uma (antes de vogal)
and|conj|A1|e
or|conj|A1|ou
but|conj|A1|mas
so|conj|A1|então, tão
yet|adv|A2|ainda, contudo
for|prep|A1|para, por
nor|conj|B1|nem
in|prep|A1|em, dentro de
on|prep|A1|em, sobre
at|prep|A1|em, às
to|prep|A1|para, a
of|prep|A1|de
by|prep|A1|por, perto de
up|adv|A1|para cima
as|conj|A1|como, enquanto
if|conj|A1|se
do|verb|A1|fazer (auxiliar)
be|verb|A1|ser, estar
am|verb|A1|sou, estou
is|verb|A1|é, está
are|verb|A1|são, estão
was|verb|A1|era, estava, foi
were|verb|A1|eram, estavam, foram
been|verb|A2|sido, estado
have|verb|A1|ter
has|verb|A1|tem (ele/ela)
had|verb|A1|tinha, teve
will|modal|A1|vai (futuro)
would|modal|A2|faria, gostaria
could|modal|A2|poderia, conseguia
should|modal|A2|deveria
may|modal|A2|pode (permissão/possibilidade)
might|modal|B1|talvez possa
must|modal|A2|deve (obrigação)
shall|modal|B2|deve, vamos
can|modal|A1|pode, consegue
need|verb|A1|precisar
not|adv|A1|não (negação)
no|det|A1|não, nenhum
yes|adv|A1|sim
ok|adv|A1|tudo bem
well|adv|A1|bem
very|adv|A1|muito
too|adv|A1|também, demais
also|adv|A1|também
just|adv|A1|apenas, acabar de
even|adv|A2|até, mesmo
all|det|A1|todo, todos
both|det|A2|ambos
each|det|A2|cada
every|det|A1|todo, cada
few|det|A2|poucos
many|det|A1|muitos (contável)
more|det|A1|mais
most|det|A2|a maioria, mais
much|det|A1|muito (incontável)
some|det|A1|algum, alguns
any|det|A1|algum, qualquer
none|pron|B1|nenhum
other|det|A1|outro
another|det|A2|um outro
such|det|B1|tal, tão
own|adj|A2|próprio
same|adj|A1|mesmo
either|det|B1|qualquer um dos dois
neither|det|B1|nenhum dos dois
this|det|A1|este, esta
that|det|A1|aquele, que
these|det|A1|estes, estas
those|det|A1|aqueles, aquelas
here|adv|A1|aqui
there|adv|A1|lá, ali
where|adv|A1|onde
when|adv|A1|quando
how|adv|A1|como
why|adv|A1|por quê
who|pron|A1|quem
what|pron|A1|o quê, qual
which|pron|A1|qual
whose|pron|B1|de quem, cujo
whom|pron|B2|a quem
than|conj|A1|do que
then|adv|A1|então, depois
now|adv|A1|agora
still|adv|A2|ainda
already|adv|A2|já
again|adv|A1|de novo, novamente
once|adv|A2|uma vez
twice|adv|A2|duas vezes
I|pron|A1|eu
you|pron|A1|você, vocês
he|pron|A1|ele
she|pron|A1|ela
it|pron|A1|ele/ela (coisas/animais)
we|pron|A1|nós
they|pron|A1|eles, elas
me|pron|A1|me, mim
him|pron|A1|ele (objeto)
her|pron|A1|ela, dela
us|pron|A1|nos, nós (objeto)
them|pron|A1|eles (objeto)
my|det|A1|meu, minha
your|det|A1|seu, sua
his|det|A1|dele
its|det|A1|dele/dela (coisa)
our|det|A1|nosso, nossa
their|det|A1|deles, delas
myself|pron|A2|eu mesmo
yourself|pron|A2|você mesmo
himself|pron|A2|ele mesmo
herself|pron|A2|ela mesma
ourselves|pron|B1|nós mesmos
themselves|pron|B1|eles mesmos
something|pron|A1|algo, alguma coisa
anything|pron|A1|qualquer coisa, nada
nothing|pron|A1|nada
everything|pron|A1|tudo
someone|pron|A1|alguém
anyone|pron|A1|qualquer pessoa, ninguém
everyone|pron|A1|todos, todo mundo
nobody|pron|A2|ninguém
`,
  },
  {
    order_index: 2,
    slug: 'verbos-de-acao-mais-comuns',
    title: 'Verbos de Ação Mais Comuns',
    description: 'Verbos essenciais que cobrem a maior parte das ações do dia a dia.',
    icon_name: 'Zap',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B1',
    entries: `
go|verb|A1|ir
come|verb|A1|vir
get|verb|A1|conseguir, pegar, ficar
make|verb|A1|fazer, criar
take|verb|A1|pegar, levar, tomar
give|verb|A1|dar
see|verb|A1|ver
know|verb|A1|saber, conhecer
think|verb|A1|pensar, achar
look|verb|A1|olhar, parecer
want|verb|A1|querer
use|verb|A1|usar
find|verb|A1|encontrar
tell|verb|A1|contar, dizer
ask|verb|A1|perguntar, pedir
seem|verb|A2|parecer
feel|verb|A1|sentir
try|verb|A1|tentar
leave|verb|A1|sair, deixar
call|verb|A1|ligar, chamar
keep|verb|A2|manter, guardar
let|verb|A2|deixar, permitir
begin|verb|A1|começar
show|verb|A1|mostrar
hear|verb|A1|ouvir
play|verb|A1|jogar, tocar, brincar
run|verb|A1|correr, administrar
move|verb|A1|mover, mudar-se
live|verb|A1|viver, morar
believe|verb|A2|acreditar
hold|verb|A2|segurar, realizar
bring|verb|A1|trazer
happen|verb|A2|acontecer
write|verb|A1|escrever
provide|verb|B1|fornecer, oferecer
sit|verb|A1|sentar
stand|verb|A1|ficar de pé
lose|verb|A2|perder
pay|verb|A1|pagar
meet|verb|A1|encontrar, conhecer
include|verb|A2|incluir
continue|verb|A2|continuar
set|verb|A2|definir, ajustar
learn|verb|A1|aprender
change|verb|A1|mudar, trocar
lead|verb|B1|liderar, conduzir
understand|verb|A1|entender
watch|verb|A1|assistir, observar
follow|verb|A2|seguir
stop|verb|A1|parar
create|verb|A2|criar
speak|verb|A1|falar
read|verb|A1|ler
spend|verb|A2|gastar, passar tempo
grow|verb|A2|crescer, cultivar
open|verb|A1|abrir
walk|verb|A1|caminhar
win|verb|A1|vencer, ganhar
offer|verb|A2|oferecer
remember|verb|A1|lembrar
love|verb|A1|amar
consider|verb|B1|considerar
appear|verb|A2|aparecer, parecer
buy|verb|A1|comprar
wait|verb|A1|esperar
serve|verb|B1|servir, atender
die|verb|A1|morrer
send|verb|A1|enviar
expect|verb|B1|esperar (expectativa)
build|verb|A2|construir
stay|verb|A1|ficar, permanecer
fall|verb|A1|cair
cut|verb|A2|cortar
reach|verb|B1|alcançar, chegar a
kill|verb|A2|matar
remain|verb|B1|permanecer
suggest|verb|A2|sugerir
raise|verb|B1|levantar, aumentar
pass|verb|A2|passar, aprovar
sell|verb|A1|vender
require|verb|B1|exigir, requerer
report|verb|B1|relatar, reportar
decide|verb|A1|decidir
pull|verb|A2|puxar
break|verb|A2|quebrar
add|verb|A1|adicionar
become|verb|A2|tornar-se
drive|verb|A1|dirigir
turn|verb|A1|virar, girar
allow|verb|B1|permitir
put|verb|A1|colocar
mean|verb|A1|significar, querer dizer
work|verb|A1|trabalhar, funcionar
help|verb|A1|ajudar
start|verb|A1|começar, iniciar
thank|verb|A1|agradecer
hope|verb|A2|esperar (esperança)
plan|verb|A1|planejar
return|verb|A2|retornar, devolver
carry|verb|A2|carregar
push|verb|A2|empurrar
catch|verb|A2|pegar, capturar
throw|verb|A2|jogar, lançar
miss|verb|A2|perder, sentir falta
visit|verb|A1|visitar
fix|verb|A2|consertar, fixar
clean|verb|A1|limpar
wash|verb|A1|lavar
cook|verb|A1|cozinhar
jump|verb|A1|pular
dance|verb|A1|dançar
sing|verb|A1|cantar
smile|verb|A2|sorrir
laugh|verb|A2|rir
cry|verb|A2|chorar, gritar
touch|verb|A2|tocar
grab|verb|B1|agarrar
drop|verb|A2|derrubar, deixar cair
hit|verb|A2|bater, atingir
finish|verb|A1|terminar
close|verb|A1|fechar
check|verb|A1|verificar, checar
choose|verb|A2|escolher
share|verb|A2|compartilhar
prepare|verb|A2|preparar
compare|verb|B1|comparar
repeat|verb|A2|repetir
`,
  },
  {
    order_index: 3,
    slug: 'verbos-de-estado-e-percepcao',
    title: 'Verbos de Estado e Percepção',
    description: 'Verbos que descrevem estados mentais, crenças, emoções e sentidos.',
    icon_name: 'Eye',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
realize|verb|B1|perceber, realizar
forget|verb|A1|esquecer
suppose|verb|B1|supor
matter|verb|B1|importar (fazer diferença)
exist|verb|B1|existir
belong|verb|B1|pertencer
contain|verb|B1|conter
involve|verb|B1|envolver
represent|verb|B1|representar
consist|verb|B2|consistir
depend|verb|B1|depender
tend|verb|B2|tender a
prefer|verb|A2|preferir
wish|verb|A2|desejar
like|verb|A1|gostar
hate|verb|A2|odiar
fear|verb|B1|temer
worry|verb|A2|preocupar-se
trust|verb|B1|confiar
doubt|verb|B1|duvidar
wonder|verb|B1|perguntar-se, imaginar
notice|verb|B1|notar, perceber
recognize|verb|B1|reconhecer
imagine|verb|A2|imaginar
guess|verb|A2|adivinhar, achar
agree|verb|A2|concordar
disagree|verb|B1|discordar
refuse|verb|B1|recusar
accept|verb|A2|aceitar
deny|verb|B2|negar
admit|verb|B1|admitir
promise|verb|B1|prometer
deserve|verb|B1|merecer
owe|verb|B1|dever (dinheiro/favor)
fit|verb|A2|caber, servir, ajustar
sound|verb|A2|soar, parecer
taste|verb|A2|provar, ter gosto
smell|verb|A2|cheirar
seemingly|adv|C1|aparentemente
lack|verb|B2|carecer de, faltar
assume|verb|B2|presumir, assumir
suspect|verb|B2|suspeitar
appreciate|verb|B1|apreciar, agradecer
regret|verb|B1|arrepender-se, lamentar
expecting|adj|B1|à espera de
desire|verb|B2|desejar intensamente
possess|verb|B2|possuir
resemble|verb|C1|assemelhar-se
supposing|conj|B2|supondo que
foresee|verb|C1|prever, antever
`,
  },
  {
    order_index: 4,
    slug: 'adjetivos-mais-usados',
    title: 'Adjetivos Mais Usados',
    description: 'Os adjetivos fundamentais para descrever pessoas, coisas e situações.',
    icon_name: 'Sparkles',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
good|adj|A1|bom
bad|adj|A1|ruim
great|adj|A1|ótimo, grande
big|adj|A1|grande
small|adj|A1|pequeno
large|adj|A2|grande, amplo
high|adj|A1|alto
low|adj|A2|baixo
long|adj|A1|longo, comprido
short|adj|A1|curto, baixo
old|adj|A1|velho, antigo
new|adj|A1|novo
young|adj|A1|jovem
first|adj|A1|primeiro
last|adj|A1|último, passado
right|adj|A1|certo, direito
wrong|adj|A1|errado
true|adj|A1|verdadeiro
false|adj|A2|falso
real|adj|A2|real
different|adj|A1|diferente
important|adj|A1|importante
possible|adj|A2|possível
impossible|adj|A2|impossível
necessary|adj|B1|necessário
easy|adj|A1|fácil
hard|adj|A1|difícil, duro
difficult|adj|A1|difícil
simple|adj|A2|simples
clear|adj|A2|claro
sure|adj|A1|certo, seguro
ready|adj|A1|pronto
free|adj|A1|livre, grátis
full|adj|A1|cheio
empty|adj|A2|vazio
strong|adj|A2|forte
weak|verb|A2|fraco
public|adj|A2|público
private|adj|B1|privado
political|adj|B1|político
social|adj|A2|social
economic|adj|B1|econômico
national|adj|B1|nacional
local|adj|A2|local
personal|adj|A2|pessoal
natural|adj|A2|natural
human|adj|A2|humano
beautiful|adj|A1|bonito, lindo
ugly|adj|A2|feio
dirty|adj|A1|sujo
safe|adj|A2|seguro
dangerous|adj|A2|perigoso
healthy|adj|A2|saudável
sick|adj|A1|doente
happy|adj|A1|feliz
sad|adj|A1|triste
angry|adj|A1|bravo, com raiva
afraid|adj|A2|com medo
tired|adj|A1|cansado
busy|adj|A1|ocupado
quiet|adj|A2|quieto, silencioso
loud|adj|A2|alto (som), barulhento
fast|adj|A1|rápido
slow|adj|A1|lento
hot|adj|A1|quente
cold|adj|A1|frio
early|adj|A1|cedo
late|adj|A1|tarde, atrasado
special|adj|A2|especial
common|adj|B1|comum
general|adj|B1|geral
main|adj|A2|principal
basic|adj|B1|básico
major|adj|B1|principal, maior
serious|adj|A2|sério
certain|adj|B1|certo, determinado
available|adj|A2|disponível
able|adj|A2|capaz
likely|adj|B1|provável
whole|adj|A2|inteiro
single|adj|A2|único, solteiro
central|adj|B1|central
historical|adj|B1|histórico
original|adj|B1|original
final|adj|A2|final
perfect|adj|A2|perfeito
complete|adj|A2|completo
exact|adj|B1|exato
recent|adj|B1|recente
current|adj|B1|atual
previous|adj|B1|anterior
future|adj|A2|futuro
modern|adj|A2|moderno
traditional|adj|B1|tradicional
official|adj|B1|oficial
useful|adj|A2|útil
cheap|adj|A1|barato
expensive|adj|A1|caro
rich|adj|A2|rico
poor|adj|A2|pobre
bright|adj|A2|brilhante, claro
dark|adj|A1|escuro
heavy|adj|A2|pesado
soft|adj|A2|macio, suave
warm|adj|A1|morno, caloroso
cool|adj|A1|fresco, legal
wet|adj|A2|molhado
dry|adj|A2|seco
wide|adj|A2|largo, amplo
narrow|adj|B1|estreito
deep|adj|A2|profundo
flat|adj|A2|plano, liso
fresh|adj|A2|fresco
sweet|adj|A2|doce
strange|adj|A2|estranho
famous|adj|A1|famoso
popular|adj|A2|popular
polite|adj|B1|educado
rude|adj|B1|grosseiro
brave|adj|B1|corajoso
clever|adj|A2|esperto, inteligente
smart|adj|A2|inteligente
funny|adj|A1|engraçado
nice|adj|A1|legal, agradável
kind|adj|A2|gentil, tipo
`,
  },
  {
    order_index: 5,
    slug: 'adverbios-mais-usados',
    title: 'Advérbios Mais Usados',
    description: 'Modificam verbos, adjetivos e frases inteiras dando precisão e ritmo.',
    icon_name: 'SlidersHorizontal',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
really|adv|A1|realmente
quite|adv|A2|bastante, bem
rather|adv|B1|bastante, de preferência
enough|adv|A2|suficiente, bastante
almost|adv|A2|quase
nearly|adv|A2|quase
only|adv|A1|apenas, só
soon|adv|A2|em breve, logo
always|adv|A1|sempre
never|adv|A1|nunca
often|adv|A1|frequentemente
usually|adv|A1|geralmente
sometimes|adv|A1|às vezes
rarely|adv|B1|raramente
mostly|adv|B1|principalmente
mainly|adv|B1|principalmente
especially|adv|A2|especialmente
particularly|adv|B2|particularmente
actually|adv|A2|na verdade
basically|adv|B1|basicamente
certainly|adv|A2|certamente
clearly|adv|B1|claramente
completely|adv|B1|completamente
definitely|adv|B1|definitivamente
easily|adv|A2|facilmente
exactly|adv|A2|exatamente
finally|adv|A2|finalmente
generally|adv|B1|geralmente
however|adv|B1|porém, no entanto
instead|adv|A2|em vez disso
maybe|adv|A1|talvez
meanwhile|adv|B2|enquanto isso
moreover|adv|B2|além disso
nevertheless|adv|B2|no entanto, todavia
normally|adv|A2|normalmente
obviously|adv|B1|obviamente
perhaps|adv|A2|talvez
possibly|adv|B1|possivelmente
probably|adv|A2|provavelmente
quickly|adv|A1|rapidamente
recently|adv|B1|recentemente
roughly|adv|B2|aproximadamente
seriously|adv|B1|seriamente
simply|adv|B1|simplesmente
slightly|adv|B1|levemente
slowly|adv|A1|lentamente
suddenly|adv|A2|de repente
therefore|adv|B2|portanto
together|adv|A1|juntos
totally|adv|B1|totalmente
truly|adv|B1|verdadeiramente
typically|adv|B2|tipicamente
widely|adv|B2|amplamente
anyway|adv|A2|de qualquer forma
hardly|adv|B1|mal, dificilmente
barely|adv|B2|mal, quase nada
merely|adv|C1|meramente
mostly|adv|B1|na maior parte
currently|adv|B1|atualmente
immediately|adv|A2|imediatamente
gradually|adv|B2|gradualmente
directly|adv|B1|diretamente
properly|adv|B1|adequadamente
carefully|adv|A2|cuidadosamente
quietly|adv|A2|silenciosamente
loudly|adv|A2|alto (volume)
deeply|adv|B1|profundamente
strongly|adv|B1|fortemente
highly|adv|B1|altamente
fully|adv|B1|completamente
partly|adv|B1|parcialmente
abroad|adv|A2|no exterior
ahead|adv|B1|à frente
apart|adv|B1|separado
aside|adv|B2|de lado
elsewhere|adv|B2|em outro lugar
everywhere|adv|A2|em toda parte
nowhere|adv|A2|em lugar nenhum
somewhere|adv|A2|em algum lugar
otherwise|adv|B1|caso contrário
`,
  },
  {
    order_index: 6,
    slug: 'preposicoes-e-conectores',
    title: 'Preposições e Conectores',
    description: 'Essenciais para construir frases coesas e fluídas em inglês.',
    icon_name: 'Link2',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
with|prep|A1|com
about|prep|A1|sobre, cerca de
from|prep|A1|de (origem)
into|prep|A1|para dentro de
through|prep|A2|através de
after|prep|A1|depois de
before|prep|A1|antes de
during|prep|A2|durante
until|prep|A2|até
since|prep|A2|desde, já que
between|prep|A1|entre (dois)
among|prep|B1|entre (vários)
against|prep|A2|contra
behind|prep|A1|atrás de
below|prep|A2|abaixo de
above|prep|A2|acima de
across|prep|A2|através de, do outro lado
along|prep|A2|ao longo de
around|prep|A1|ao redor de, cerca de
near|prep|A1|perto de
outside|prep|A2|fora de
inside|prep|A2|dentro de
because|conj|A1|porque
although|conj|B1|embora
though|conj|B1|embora, porém
while|conj|A2|enquanto
unless|conj|B1|a menos que
whether|conj|B1|se (alternativa)
furthermore|adv|B2|além disso
besides|prep|B1|além de
despite|prep|B2|apesar de
except|prep|A2|exceto
including|prep|A2|incluindo
regarding|prep|B2|a respeito de
according|prep|B1|de acordo com
due|adj|B1|devido a
thanks|noun|A1|graças, obrigado
unlike|prep|B1|diferente de
throughout|prep|B2|por todo, durante todo
via|prep|B1|via, por meio de
within|prep|B1|dentro de
without|prep|A1|sem
beyond|prep|B2|além de
towards|prep|B1|em direção a
upon|prep|B2|sobre, ao
beneath|prep|B2|debaixo de
beside|prep|A2|ao lado de
worth|prep|B1|que vale a pena
onto|prep|A2|para cima de
under|prep|A1|debaixo de
over|prep|A1|sobre, acima de, mais de
off|prep|A1|fora, desligado
out|adv|A1|fora
down|adv|A1|para baixo
plus|prep|B1|mais, além de
minus|prep|B2|menos (subtração)
per|prep|B1|por (unidade)
concerning|prep|C1|relativo a
whereas|conj|B2|enquanto que
provided|conj|B2|desde que
`,
  },
  {
    order_index: 7,
    slug: 'numeros-tempo-e-frequencia',
    title: 'Números, Tempo e Frequência',
    description: 'Tudo para falar de quantidades, datas, horários e frequência.',
    icon_name: 'Clock',
    source_origin: 'pdf_core',
    cefr_range: 'A1-A2',
    entries: `
one|num|A1|um
two|num|A1|dois
three|num|A1|três
four|num|A1|quatro
five|num|A1|cinco
six|num|A1|seis
seven|num|A1|sete
eight|num|A1|oito
nine|num|A1|nove
ten|num|A1|dez
eleven|num|A1|onze
twelve|num|A1|doze
twenty|num|A1|vinte
thirty|num|A1|trinta
hundred|num|A1|cem, centena
thousand|num|A1|mil
million|num|A1|milhão
billion|num|A2|bilhão
second|num|A1|segundo
third|num|A1|terceiro
half|noun|A1|metade
quarter|noun|A2|um quarto, trimestre
percent|noun|A2|por cento
year|noun|A1|ano
month|noun|A1|mês
week|noun|A1|semana
day|noun|A1|dia
hour|noun|A1|hora
minute|noun|A1|minuto
time|noun|A1|tempo, hora, vez
moment|noun|A1|momento
period|noun|A2|período
today|noun|A1|hoje
yesterday|noun|A1|ontem
tomorrow|noun|A1|amanhã
morning|noun|A1|manhã
afternoon|noun|A1|tarde
evening|noun|A1|noite (início)
night|noun|A1|noite
midnight|noun|A2|meia-noite
noon|noun|A2|meio-dia
weekend|noun|A1|fim de semana
Monday|noun|A1|segunda-feira
Tuesday|noun|A1|terça-feira
Wednesday|noun|A1|quarta-feira
Thursday|noun|A1|quinta-feira
Friday|noun|A1|sexta-feira
Saturday|noun|A1|sábado
Sunday|noun|A1|domingo
January|noun|A1|janeiro
February|noun|A1|fevereiro
March|noun|A1|março
April|noun|A1|abril
May|noun|A1|maio
June|noun|A1|junho
July|noun|A1|julho
August|noun|A1|agosto
September|noun|A1|setembro
October|noun|A1|outubro
November|noun|A1|novembro
December|noun|A1|dezembro
daily|adj|A2|diário
weekly|adj|A2|semanal
monthly|adj|B1|mensal
annually|adv|B2|anualmente
ago|adv|A1|atrás (tempo)
century|noun|B1|século
decade|noun|B1|década
date|noun|A1|data
schedule|noun|A2|agenda, cronograma
calendar|noun|A2|calendário
deadline|noun|B1|prazo final
duration|noun|B2|duração
nowadays|adv|B1|hoje em dia
forever|adv|A2|para sempre
meanwhile|adv|B2|nesse meio tempo
tonight|adv|A1|hoje à noite
`,
  },
  {
    order_index: 8,
    slug: 'pessoas-e-relacionamentos',
    title: 'Pessoas e Relacionamentos',
    description: 'Vocabulário essencial para falar sobre família, profissões e grupos sociais.',
    icon_name: 'Users',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B1',
    entries: `
person|noun|A1|pessoa
people|noun|A1|pessoas, gente
man|noun|A1|homem
woman|noun|A1|mulher
child|noun|A1|criança
children|noun|A1|crianças
boy|noun|A1|menino
girl|noun|A1|menina
baby|noun|A1|bebê
adult|noun|A1|adulto
family|noun|A1|família
parent|noun|A1|pai ou mãe
mother|noun|A1|mãe
father|noun|A1|pai
brother|noun|A1|irmão
sister|noun|A1|irmã
son|noun|A1|filho
daughter|noun|A1|filha
husband|noun|A1|marido
wife|noun|A1|esposa
friend|noun|A1|amigo
partner|noun|A2|parceiro, sócio
colleague|noun|A2|colega de trabalho
neighbor|noun|A2|vizinho
stranger|noun|B1|estranho, desconhecido
citizen|noun|B1|cidadão
resident|noun|B2|residente, morador
member|noun|A2|membro
leader|noun|A2|líder
worker|noun|A1|trabalhador
teacher|noun|A1|professor
student|noun|A1|estudante, aluno
doctor|noun|A1|médico
nurse|noun|A1|enfermeiro
police|noun|A1|polícia
soldier|noun|A2|soldado
artist|noun|A1|artista
writer|noun|A1|escritor
musician|noun|A2|músico
researcher|noun|B1|pesquisador
president|noun|A2|presidente
minister|noun|B1|ministro
director|noun|A2|diretor
manager|noun|A2|gerente
owner|noun|A2|dono, proprietário
employee|noun|A2|funcionário
customer|noun|A1|cliente (loja/serviço)
client|noun|B1|cliente (corporativo)
patient|noun|A2|paciente
victim|noun|B1|vítima
community|noun|A2|comunidade
society|noun|B1|sociedade
individual|noun|B1|indivíduo
generation|noun|B1|geração
population|noun|A2|população
group|noun|A1|grupo
team|noun|A1|equipe, time
couple|noun|A2|casal
crowd|noun|A2|multidão
uncle|noun|A1|tio
aunt|noun|A1|tia
cousin|noun|A1|primo, prima
grandfather|noun|A1|avô
grandmother|noun|A1|avó
boyfriend|noun|A1|namorado
girlfriend|noun|A1|namorada
guest|noun|A2|convidado, hóspede
host|noun|B1|anfitrião
boss|noun|A2|chefe
lawyer|noun|A2|advogado
engineer|noun|A2|engenheiro
driver|noun|A1|motorista
chef|noun|A2|chef de cozinha
neighboring|adj|B2|vizinho
relative|noun|A2|parente
relationship|noun|A2|relacionamento
friendship|noun|B1|amizade
marriage|noun|B1|casamento
wedding|noun|A2|casamento (cerimônia)
divorce|noun|B1|divórcio
`,
  },
  {
    order_index: 9,
    slug: 'lugares-e-espaco',
    title: 'Lugares e Espaço',
    description: 'Para descrever onde as coisas estão e se orientar em qualquer lugar.',
    icon_name: 'MapPin',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B1',
    entries: `
place|noun|A1|lugar
area|noun|A1|área, região
region|noun|A2|região
country|noun|A1|país
nation|noun|B1|nação
state|noun|A2|estado
city|noun|A1|cidade
town|noun|A1|cidade pequena, vila
village|noun|A2|vilarejo
district|noun|B1|distrito, bairro
street|noun|A1|rua
road|noun|A1|estrada, via
avenue|noun|A2|avenida
building|noun|A1|prédio, edifício
house|noun|A1|casa
home|noun|A1|lar, casa
room|noun|A1|quarto, sala
floor|noun|A1|chão, andar
door|noun|A1|porta
window|noun|A1|janela
school|noun|A1|escola
hospital|noun|A1|hospital
church|noun|A1|igreja
store|noun|A1|loja
market|noun|A1|mercado
office|noun|A1|escritório
museum|noun|A1|museu
library|noun|A1|biblioteca
park|noun|A1|parque
garden|noun|A1|jardim
land|noun|A2|terra, terreno
ground|noun|A2|chão, solo
field|noun|A2|campo
forest|noun|A2|floresta
mountain|noun|A1|montanha
river|noun|A1|rio
lake|noun|A2|lago
sea|noun|A1|mar
ocean|noun|A2|oceano
beach|noun|A1|praia
north|noun|A1|norte
south|noun|A1|sul
east|noun|A1|leste
west|noun|A1|oeste
center|noun|A1|centro
middle|noun|A2|meio
side|noun|A1|lado
corner|noun|A2|esquina, canto
edge|noun|B1|borda
border|noun|B1|fronteira
top|noun|A1|topo, parte de cima
bottom|noun|A2|fundo, parte de baixo
front|noun|A1|frente
back|noun|A1|atrás, costas
left|noun|A1|esquerda
distance|noun|A2|distância
direction|noun|A2|direção
position|noun|A2|posição
location|noun|A2|localização
space|noun|A2|espaço
world|noun|A1|mundo
universe|noun|B1|universo
neighborhood|noun|B1|bairro, vizinhança
square|noun|A2|praça, quadrado
bridge|noun|A2|ponte
harbor|noun|B2|porto
capital|noun|A2|capital
island|noun|A2|ilha
valley|noun|B1|vale
desert|noun|A2|deserto
`,
  },
  {
    order_index: 10,
    slug: 'corpo-e-saude',
    title: 'Corpo e Saúde',
    description: 'Palavras fundamentais sobre corpo humano, bem-estar e cuidados médicos.',
    icon_name: 'HeartPulse',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B1',
    entries: `
body|noun|A1|corpo
head|noun|A1|cabeça
face|noun|A1|rosto
eye|noun|A1|olho
ear|noun|A1|orelha, ouvido
nose|noun|A1|nariz
mouth|noun|A1|boca
tooth|noun|A1|dente
teeth|noun|A1|dentes
lip|noun|A2|lábio
hair|noun|A1|cabelo
neck|noun|A2|pescoço
shoulder|noun|A2|ombro
arm|noun|A1|braço
hand|noun|A1|mão
finger|noun|A2|dedo (mão)
chest|noun|B1|peito
stomach|noun|A2|estômago, barriga
leg|noun|A1|perna
foot|noun|A1|pé
feet|noun|A1|pés
knee|noun|A2|joelho
heart|noun|A2|coração
brain|noun|A2|cérebro
blood|noun|A2|sangue
skin|noun|A2|pele
bone|noun|A2|osso
muscle|noun|B1|músculo
voice|noun|A2|voz
health|noun|A1|saúde
disease|noun|B1|doença
illness|noun|A2|enfermidade, doença
pain|noun|A2|dor
injury|noun|B1|ferimento, lesão
surgery|noun|B1|cirurgia
medicine|noun|A2|remédio, medicina
treatment|noun|B1|tratamento
hungry|adj|A1|com fome
thirsty|adj|A1|com sede
alive|adj|A2|vivo
eat|verb|A1|comer
drink|verb|A1|beber
sleep|verb|A1|dormir
breathe|verb|B1|respirar
exercise|noun|A1|exercício
rest|verb|A2|descansar
recover|verb|B1|recuperar-se
headache|noun|A2|dor de cabeça
fever|noun|A2|febre
cough|verb|A2|tossir, tosse
cold_illness|noun|A1|resfriado
allergy|noun|B1|alergia
diet|noun|A2|dieta
weight|noun|A2|peso
height|noun|A2|altura
symptom|noun|B2|sintoma
clinic|noun|B1|clínica
pharmacy|noun|A2|farmácia
appointment|noun|A2|consulta, compromisso
emergency|noun|B1|emergência
`,
  },
  {
    order_index: 11,
    slug: 'emocoes-e-estados-mentais',
    title: 'Emoções e Estados Mentais',
    description: 'Para expressar sentimentos, reações e pensamentos com naturalidade.',
    icon_name: 'Smile',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
worried|adj|A2|preocupado
surprised|adj|A2|surpreso
excited|adj|A1|empolgado, animado
bored|adj|A2|entediado
confused|adj|A2|confuso
proud|adj|B1|orgulhoso
dislike|verb|B1|não gostar de
enjoy|verb|A1|curtir, aproveitar
interest|noun|A2|interesse
concern|noun|B1|preocupação
worry|noun|A2|preocupação
fear|noun|A2|medo
stress|noun|B1|estresse
anxiety|noun|B2|ansiedade
joy|noun|B1|alegria
pleasure|noun|B1|prazer
relief|noun|B1|alívio
confidence|noun|B1|confiança
respect|noun|B1|respeito
care|noun|A2|cuidado
attention|noun|A2|atenção
focus|noun|B1|foco
effort|noun|B1|esforço
thought|noun|A2|pensamento
idea|noun|A1|ideia
dream|noun|A2|sonho
memory|noun|A2|memória
experience|noun|A2|experiência
feeling|noun|A2|sentimento
emotion|noun|B1|emoção
mood|noun|B1|humor (estado de espírito)
attitude|noun|B1|atitude
opinion|noun|A2|opinião
belief|noun|B1|crença
value|noun|B1|valor
calm|adj|B1|calmo
nervous|adj|A2|nervoso
anxious|adj|B1|ansioso
disappointed|adj|B1|decepcionado
frustrated|adj|B2|frustrado
grateful|adj|B1|grato
jealous|adj|B1|com ciúmes/inveja
lonely|adj|B1|solitário
embarrassed|adj|B1|envergonhado
curious|adj|B1|curioso
satisfied|adj|B1|satisfeito
upset|adj|B1|chateado
hopeful|adj|B2|esperançoso
confident|adj|B1|confiante
creative|adj|B1|criativo
patient_adj|adj|B1|paciente (calmo)
honest|adj|B1|honesto
curiosity|noun|B2|curiosidade
patience|noun|B2|paciência
courage|noun|B2|coragem
passion|noun|B2|paixão
motivation|noun|B1|motivação
mindset|noun|B2|mentalidade
habit|noun|B1|hábito
awareness|noun|B2|consciência
`,
  },
  {
    order_index: 12,
    slug: 'comunicacao-e-linguagem',
    title: 'Comunicação e Linguagem',
    description: 'Verbos e substantivos essenciais para falar sobre conversar, ouvir e informar.',
    icon_name: 'MessageSquare',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
say|verb|A1|dizer
talk|verb|A1|conversar
answer|noun|A1|resposta, responder
discuss|verb|A2|discutir, debater
explain|verb|A2|explicar
describe|verb|A2|descrever
listen|verb|A1|escutar
respond|verb|B1|responder
reply|verb|A2|responder (mensagem)
argue|verb|B1|argumentar, discutir
word|noun|A1|palavra
sentence|noun|A1|frase
question|noun|A1|pergunta
message|noun|A1|mensagem
letter|noun|A1|carta, letra
email|noun|A1|e-mail
text|noun|A1|texto, mensagem
news|noun|A1|notícia, notícias
story|noun|A1|história
language|noun|A1|idioma, língua
English|noun|A1|inglês
Portuguese|noun|A1|português
noise|noun|A2|barulho
silence|noun|B1|silêncio
conversation|noun|A1|conversa
interview|noun|A2|entrevista
speech|noun|B1|discurso, fala
media|noun|B1|mídia
newspaper|noun|A1|jornal
radio|noun|A1|rádio
television|noun|A1|televisão
internet|noun|A1|internet
website|noun|A1|site
book|noun|A1|livro
article|noun|A2|artigo
document|noun|A2|documento
information|noun|A1|informação
data|noun|B1|dados
fact|noun|A2|fato
example|noun|A1|exemplo
point|noun|A2|ponto (ideia)
topic|noun|A2|tópico, assunto
subject|noun|A2|assunto, matéria
problem|noun|A1|problema
solution|noun|A2|solução
accent|noun|B1|sotaque
pronunciation|noun|B1|pronúncia
vocabulary|noun|A2|vocabulário
grammar|noun|A2|gramática
translation|noun|B1|tradução
meaning|noun|A2|significado
expression|noun|B1|expressão
phrase|noun|A2|expressão, frase curta
summary|noun|B1|resumo
feedback|noun|B2|retorno, avaliação
whisper|verb|B1|sussurrar
shout|verb|A2|gritar
mention|verb|B1|mencionar
introduce|verb|A2|apresentar
translate|verb|A2|traduzir
`,
  },
  {
    order_index: 13,
    slug: 'trabalho-e-educacao',
    title: 'Trabalho e Educação',
    description: 'Vocabulário profissional, acadêmico e de desenvolvimento de carreira.',
    icon_name: 'Briefcase',
    source_origin: 'pdf_core',
    cefr_range: 'A1-B2',
    entries: `
job|noun|A1|emprego, trabalho
career|noun|A2|carreira
profession|noun|B1|profissão
business|noun|A1|negócio, negócios
company|noun|A1|empresa
organization|noun|B1|organização
institution|noun|B2|instituição
industry|noun|B1|indústria, setor
sector|noun|B2|setor
meeting|noun|A1|reunião
project|noun|A2|projeto
task|noun|A2|tarefa
goal|noun|A2|meta, objetivo
result|noun|A2|resultado
success|noun|A2|sucesso
failure|noun|B1|falha, fracasso
progress|noun|B1|progresso
university|noun|A1|universidade
college|noun|A1|faculdade
class|noun|A1|aula, turma
course|noun|A1|curso
lesson|noun|A1|lição, aula
study|verb|A1|estudar
teach|verb|A1|ensinar
train|verb|A2|treinar
professor|noun|A2|professor universitário
research|noun|B1|pesquisa
knowledge|noun|B1|conhecimento
skill|noun|A2|habilidade
ability|noun|A2|capacidade, habilidade
qualification|noun|B1|qualificação
degree|noun|A2|diploma, grau
money|noun|A1|dinheiro
salary|noun|A2|salário
cost|noun|A2|custo
price|noun|A1|preço
budget|noun|B1|orçamento
economy|noun|B1|economia
trade|noun|B1|comércio
technology|noun|A2|tecnologia
computer|noun|A1|computador
software|noun|A2|software
program|noun|A2|programa
system|noun|A2|sistema
network|noun|B1|rede
digital|adj|A2|digital
online|adj|A1|online
process|noun|B1|processo
resume|noun|B1|currículo
colleagues|noun|A2|colegas
department|noun|B1|departamento
training|noun|A2|treinamento
workshop|noun|B1|oficina, workshop
certificate|noun|B1|certificado
exam|noun|A1|prova, exame
grade|noun|A2|nota, série
homework|noun|A1|lição de casa
notebook|noun|A1|caderno
presentation|noun|B1|apresentação
report_noun|noun|A2|relatório
`,
  },
];
