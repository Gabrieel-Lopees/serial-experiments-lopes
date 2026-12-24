// Ingredientes: [nome, gramas para 500 g de farinha]
// Passos: [texto, minutos do cronômetro (opcional)]
const F = ['Farinha de trigo', 500];
const aulas = [
{m:'Fundamentos', t:'Ingredientes e balança',
 intro:'Farinha forma a rede de glúten, água hidrata, fermento produz gás e sal controla a fermentação e dá sabor. Padeiro mede em porcentagem: a farinha é sempre 100%. 300 g de água em 500 g de farinha = 60% de hidratação.',
 p:[['Separe balança, tigela grande, espátula, pano e assadeira.'],['Escolha farinha com 11 g de proteína ou mais por 100 g (veja o rótulo).'],['Exercício: pese 500 g de farinha e 300 g de água, misture e sinta a massa a 60%.'],['Sove por 10 minutos: empurre, dobre e gire.',10],['Faça o teste do véu: estique um pedacinho até ficar translúcido sem rasgar.']],
 dica:'Temperatura muda tudo: no calor a massa cresce mais rápido. Olhe o volume, não só o relógio.'},
{m:'Fundamentos', t:'Dominando o forno elétrico',
 intro:'O forno elétrico aquece por resistências e costuma variar em relação ao número do botão. Pedra, chapa de aço ou uma assadeira grossa virada guarda calor e melhora a base.',
 p:[['Se puder, coloque um termômetro de forno dentro e compare com o botão.'],['Preaqueça a 230 °C com a assadeira ou pedra dentro.',30],['Teste de calor: asse 4 fatias de pão nos cantos e no centro e anote onde doura mais.',5],['Para vapor: deixe uma forma metálica no piso ou grade inferior (nunca sobre a resistência) e despeje 1 xícara de água quente ao enfornar.']],
 dica:'Use luvas secas, afaste o rosto ao abrir e nunca jogue água em vidro quente ou na resistência.'},
{m:'Pães', t:'Pão caseiro de forma', r:['1 pão','190 °C','35–40 min'],
 i:[F,['Água',310],['Sal',10],['Fermento biológico seco',6],['Açúcar',25],['Manteiga',30]],
 p:[['Misture farinha, açúcar, fermento e água. Junte sal e manteiga.'],['Sove até ficar lisa.',10],['Deixe coberta até dobrar.',60],['Abra, enrole bem apertado e ponha em forma untada de cerca de 30 × 11 cm.'],['Deixe crescer até passar um pouco da borda.',45],['Asse a 190 °C, na grade do meio.',35],['Desenforme e esfrie na grade antes de cortar.',60]],
 dica:'Dourou demais por cima? Cubra com papel-alumínio nos últimos 15 minutos.'},
{m:'Pães', t:'Pão francês', r:['8 a 9 pães','230 °C','18–22 min'],
 i:[F,['Água gelada',300],['Sal',10],['Fermento biológico seco',5],['Açúcar',10],['Manteiga ou banha',10]],
 p:[['Misture e sove até o ponto de véu.',12],['Descanse coberta.',20],['Divida em porções de 95 g, faça bolinhas e descanse.',15],['Abra cada uma e enrole, afinando as pontas.'],['Fermente até quase triplicar.',90],['Faça um corte raso e inclinado, borrife água e enforne com vapor.',10],['Retire a forma de água e doure.',10]],
 dica:'Casca pálida costuma ser forno pouco preaquecido ou massa que fermentou demais.'},
{m:'Pães', t:'Focaccia', r:['1 forma 30 × 40','230 °C','22–28 min'],
 i:[F,['Água',400],['Sal',11],['Fermento biológico seco',4],['Azeite (mais um pouco para a forma)',30]],
 p:[['Misture tudo sem sovar e descanse.',30],['Faça 3 séries de dobras, uma a cada 30 minutos.',30],['Cubra e leve à geladeira de 12 a 24 horas.'],['Passe para a forma com azeite e deixe relaxar e crescer.',120],['Afunde os dedos, regue azeite e ponha alecrim e sal grosso.'],['Asse na parte de baixo até dourar.',25]],
 dica:'Massa a 80% é grudenta mesmo. Molhe as mãos em vez de pôr mais farinha.'},
{m:'Pães', t:'Brioche', r:['2 pães','180 °C','30–35 min'],
 i:[F,['Ovos (cerca de 5)',250],['Leite',60],['Açúcar',60],['Sal',10],['Fermento biológico seco',8],['Manteiga macia',200]],
 p:[['Misture tudo menos a manteiga e sove.',10],['Junte a manteiga aos poucos até a massa ficar lisa e elástica.',15],['Fermente em temperatura ambiente.',60],['Leve à geladeira por 8 a 12 horas.'],['Modele 6 bolinhas por forma e deixe quase dobrar.',120],['Pincele ovo e asse. Cubra se escurecer.',30]],
 dica:'Com batedeira, pare se o motor esquentar. Calor demais derrete a manteiga.'},
{m:'Pães', t:'Fermentação natural', r:['1 pão grande','250 → 220 °C','45 min'],
 i:[F,['Água',350],['Levain ativo',100],['Sal',10]],
 p:[['Crie o levain: 50 g de farinha integral + 50 g de água em pote limpo, coberto sem vedar.'],['Todo dia, guarde 50 g e alimente com 50 g de farinha e 50 g de água, por 7 a 14 dias, até dobrar em 4 a 8 horas. Descarte se houver mofo ou manchas rosadas ou alaranjadas.'],['Misture farinha e água e descanse.',60],['Junte levain e sal. Faça 4 séries de dobras a cada 30 minutos.',30],['Deixe crescer cerca de 50% a 70%, modele e leve à geladeira de 12 a 18 horas.'],['Preaqueça a 250 °C com pedra ou assadeira.',40],['Corte, enforne com vapor.',20],['Retire a água, baixe para 220 °C e termine.',25]],
 dica:'As primeiras fornadas servem para conhecer seu levain. Anote horários e temperatura.'},
{m:'Pizzas', t:'Massa rápida de pizza', r:['4 discos de 210 g','250 °C','7–10 min'],
 i:[F,['Água',310],['Sal',13],['Fermento biológico seco',4],['Azeite',15]],
 p:[['Misture e sove.',10],['Descanse coberta até dobrar.',60],['Divida em 4 bolas e descanse.',30],['Preaqueça no máximo com a pedra ou assadeira.',40],['Abra com as mãos do centro para fora, deixando a borda.'],['Monte sobre papel-manteiga e deslize para a pedra quente.',8]],
 dica:'Pouco recheio. Excesso solta água e deixa o meio cru.'},
{m:'Pizzas', t:'Longa fermentação (estilo napolitano)', r:['4 discos','250 °C','6–9 min'],
 i:[F,['Água',325],['Sal',14],['Fermento biológico seco',1]],
 p:[['Dissolva o fermento na água, junte a farinha e depois o sal.'],['Sove até alisar.',10],['Descanse fora da geladeira.',120],['Boleie e leve à geladeira, em pote fechado, de 24 a 48 horas.'],['Tire da geladeira antes de abrir.',120],['Preaqueça no máximo. Asse perto da resistência superior; use o grill no final se o seu forno tiver.',7]],
 dica:'A napolitana tradicional pede forno bem mais quente. Em casa fica uma ótima versão adaptada.'},
{m:'Pizzas', t:'Molho e coberturas', r:['molho para 4 pizzas','sem fogo','10 min'],
 p:[['Amasse com as mãos 400 g de tomate pelado.'],['Tempere com 6 g de sal, manjericão e um fio de azeite. Não precisa cozinhar.'],['Margherita: 70 g de molho, 100 g de muçarela bem escorrida, manjericão.'],['Calabresa: molho, muçarela, calabresa fina e cebola.'],['Doce: banana, canela e um pouco de açúcar sobre muçarela.']],
 dica:'Muçarela de búfala deve escorrer por pelo menos 1 hora na geladeira.'},
{m:'Pizzas', t:'Pizza de forma', r:['1 forma 30 × 40','250 °C','18–22 min'],
 i:[F,['Água',350],['Sal',10],['Fermento biológico seco',5],['Azeite',25]],
 p:[['Misture, descanse 15 minutos e faça dobras.',15],['Deixe dobrar.',90],['Espalhe na forma com azeite. Se encolher, espere e estique de novo.',30],['Passe só o molho e asse na parte de baixo.',12],['Cubra com queijo e recheio e volte ao forno.',8]],
 dica:'Projeto final: faça uma pizza para alguém e peça uma nota sincera.'}
];
const prova = [
 ['500 g de farinha e 325 g de água dão qual hidratação?',['60%','65%','75%'],1],
 ['Para que serve o vapor no começo do forno?',['Ajudar o pão a expandir antes da casca firmar','Salgar a casca','Esfriar o forno'],0],
 ['A base da pizza saiu crua. O que ajuda?',['Mais recheio','Preaquecer bem a pedra ou assadeira','Abrir a porta várias vezes'],1],
 ['Onde fermentar a massa por 24 a 48 horas?',['No sol','Na bancada','Na geladeira'],2]
];

let feito = {};
try { feito = JSON.parse(localStorage.getItem('forno') || '{}') || {}; } catch (e) {}
const salvar = () => { try { localStorage.setItem('forno', JSON.stringify(feito)); } catch (e) {} };
const $ = s => document.querySelector(s);
let atual = 0;

const completa = n => aulas[n].p.every((_, k) => feito[n + '-' + k]);

function placar() {
  const n = aulas.filter((_, i) => completa(i)).length;
  $('#lcd').textContent = String(n).padStart(2, '0') + '/' + aulas.length;
  $('#barra').style.width = n / aulas.length * 100 + '%';
  document.querySelectorAll('#menu button').forEach((b, i) => {
    b.textContent = (i < aulas.length ? (completa(i) ? '✅ ' : '🍞 ') + aulas[i].t : '🎓 Prova e certificado');
    b.toggleAttribute('aria-current', i === atual);
    if (i === atual) b.setAttribute('aria-current', 'page');
  });
}

function menu() {
  let grupo = '', html = '';
  aulas.forEach((a, i) => {
    if (a.m !== grupo) html += `<h3>${grupo = a.m}</h3>`;
    html += `<button data-a="${i}"></button>`;
  });
  $('#menu').innerHTML = html + `<h3>Formatura</h3><button data-a="${aulas.length}"></button>`;
}

function tabela(farinha) {
  $('#ing').innerHTML = aulas[atual].i.map(([nome, g]) => {
    const v = g * farinha / 500;
    return `<tr><td>${nome}</td><td>${v < 20 ? v.toFixed(1).replace('.', ',') : Math.round(v)} g</td><td>${Math.round(g / 5 * 10) / 10}%</td></tr>`;
  }).join('');
}

function mostrar(i) {
  atual = i;
  const c = $('#conteudo');
  if (i === aulas.length) { mostrarProva(c); placar(); return; }
  const a = aulas[i];
  c.innerHTML = `<h2>${a.t}</h2>
  ${a.r ? `<ul class="ficha">${a.r.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
  ${a.intro ? `<p>${a.intro}</p>` : ''}
  ${a.i ? `<h3>Calculadora de ingredientes</h3>
    <label>Quanta farinha você vai usar (g)? <input type="number" id="farinha" value="500" min="100" max="3000" step="50"></label>
    <table id="ing"></table><small>A porcentagem é em relação à farinha. Mudando a quantidade, ajuste formas e tempo de forno.</small>` : ''}
  <h3>Mão na massa</h3>
  ${a.p.map(([txt, min], k) => `<div class="passo">
    <input type="checkbox" aria-label="Passo ${k + 1} feito" data-k="${i}-${k}" ${feito[i + '-' + k] ? 'checked' : ''}>
    <div>${txt}</div>${min ? `<button class="aqua" data-min="${min}" data-n="${a.t}, passo ${k + 1}">⏰ ${min} min</button>` : ''}</div>`).join('')}
  <p class="nota"><b>Dica do padeiro:</b> ${a.dica}</p>
  ${i ? `<button class="aqua" data-a="${i - 1}">Aula anterior</button>` : ''}
  <button class="aqua" data-a="${i + 1}">Próxima aula</button>`;
  if (a.i) tabela(500);
  placar();
}

function mostrarProva(c) {
  c.innerHTML = `<h2>Prova final</h2><p>Acerte as ${prova.length} perguntas para liberar o certificado.</p>` +
    prova.map(([q, ops], n) => `<fieldset><legend>${q}</legend>${ops.map((o, k) => `<label><input type="radio" name="q${n}" value="${k}"> ${o}</label>`).join('')}</fieldset>`).join('') +
    `<p><label>Seu nome: <input type="text" id="nome" maxlength="40"></label></p>
    <button class="aqua" id="corrigir">Corrigir prova</button><div id="res" role="status"></div>`;
}

function corrigir() {
  const certas = prova.filter(([, , r], n) => $(`input[name=q${n}]:checked`)?.value == r).length;
  const res = $('#res');
  if (certas < prova.length) { res.textContent = `Você acertou ${certas} de ${prova.length}. Revise as aulas e tente de novo.`; return; }
  const feitas = aulas.filter((_, i) => completa(i)).length;
  res.innerHTML = `<div class="certificado"><h2>Certificado</h2><p><b id="quem"></b> acertou a prova final do curso Forno &amp; Farinha, com ${feitas} de ${aulas.length} aulas práticas concluídas.</p><p>🥖 🍕 🏅</p></div>`;
  $('#quem').textContent = $('#nome').value.trim() || 'Este padeiro';
}

let relogio, audio;
function cronometro(min, nome) {
  clearInterval(relogio);
  try { audio = audio || new AudioContext(); audio.resume(); } catch (e) {}
  const fim = Date.now() + min * 60000;
  $('#timer').hidden = false;
  $('#timer').classList.remove('fim');
  $('#tnome').textContent = nome;
  const tique = () => {
    const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    $('#tempo').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    if (!s) {
      clearInterval(relogio);
      $('#timer').classList.add('fim');
      $('#tnome').textContent = 'Tempo! ' + nome;
      try { const o = audio.createOscillator(); o.connect(audio.destination); o.start(); o.stop(audio.currentTime + 1); } catch (e) {}
    }
  };
  tique();
  relogio = setInterval(tique, 500);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.a) { mostrar(+b.dataset.a); $('#conteudo').focus({preventScroll:true}); $('#conteudo').scrollIntoView(); }
  else if (b.dataset.min) cronometro(+b.dataset.min, b.dataset.n);
  else if (b.id === 'corrigir') corrigir();
  else if (b.id === 'tparar') { clearInterval(relogio); $('#timer').hidden = true; }
});
document.addEventListener('change', e => {
  const k = e.target.dataset.k;
  if (k) { feito[k] = e.target.checked; salvar(); placar(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'farinha' && +e.target.value > 0) tabela(+e.target.value);
});

menu();
mostrar(0);
