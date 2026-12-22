const texts = {
  es: {
    docs: 'Documentación',
    code: 'Código',
    title: 'Juega un torneo completo',
    intro:
      'Cada botón llama a la API de verdad. Verás qué se pidió, quién lo pidió y qué respondió.',
    log: 'Peticiones',
    logEmpty: 'Aquí aparecerán cuando empieces.',
    probe: 'Intentar borrarlo como jugador',
    foot: 'Los torneos se borran después de una hora.',
    start: [
      'Crea el torneo',
      'Seis jugadores esperan. Solo un administrador puede crear el torneo.',
      'Crear torneo',
    ],
    created: [
      'Inscribe a los jugadores',
      'Cada uno entra con su propia cuenta. Al llegar a seis, el cupo se cierra.',
      'Inscribir a los seis',
    ],
    joined: [
      'Sortea las partidas',
      'El cupo está lleno. La API arma las parejas al azar.',
      'Sortear partidas',
    ],
    drawn: [
      'Pon los resultados',
      'Cambia los marcadores si quieres y guárdalos.',
      'Guardar resultados',
    ],
    done: [
      'Tabla de posiciones',
      'La API la calcula con las partidas ganadas.',
      'Jugar otro torneo',
    ],
    player: 'Jugador',
    wins: 'Ganadas',
    score: (p) => `Marcador de ${p}`,
    denied: 'La API lo rechazó: solo un administrador puede borrar torneos.',
    invalid: 'Los marcadores deben ser números enteros, de 0 en adelante.',
    failed: 'La API no respondió como se esperaba. Vuelve a intentarlo.',
    busy: 'Hiciste muchas peticiones seguidas. Espera un minuto y sigue.',
    admin: 'administrador',
    visitor: 'visitante',
    cup: 'Copa',
  },
  en: {
    docs: 'Documentation',
    code: 'Code',
    title: 'Play a whole tournament',
    intro:
      'Every button calls the real API. You will see what was requested, who asked and what came back.',
    log: 'Requests',
    logEmpty: 'They will show up here once you start.',
    probe: 'Try to delete it as a player',
    foot: 'Tournaments are deleted after an hour.',
    start: [
      'Create the tournament',
      'Six players are waiting. Only an administrator can create the tournament.',
      'Create tournament',
    ],
    created: [
      'Sign up the players',
      'Each one joins with their own account. At six, registration closes.',
      'Sign up all six',
    ],
    joined: [
      'Draw the matches',
      'The tournament is full. The API pairs the players at random.',
      'Draw matches',
    ],
    drawn: [
      'Enter the results',
      'Change the scores if you like, then save them.',
      'Save results',
    ],
    done: [
      'Leaderboard',
      'The API works it out from the matches won.',
      'Play another tournament',
    ],
    player: 'Player',
    wins: 'Wins',
    score: (p) => `Score for ${p}`,
    denied: 'The API refused: only an administrator can delete tournaments.',
    invalid: 'Scores must be whole numbers, 0 or higher.',
    failed: 'The API did not answer as expected. Please try again.',
    busy: 'That was a lot of requests in a row. Wait a minute and carry on.',
    admin: 'administrator',
    visitor: 'visitor',
    cup: 'Cup',
  },
};

const $ = (id) => document.getElementById(id);
const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

const state = {
  step: 'start',
  session: null,
  id: null,
  joined: new Set(),
  matches: [],
  scores: new Map(),
  saved: new Set(),
  board: [],
};
let message = '';
let lang = new URLSearchParams(location.search).get('lang');
if (!texts[lang]) lang = navigator.language.startsWith('es') ? 'es' : 'en';

class ApiError extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

/** Calls the API and writes the request in the log. */
async function call(method, path, user, body) {
  const started = performance.now();
  const headers = {};
  if (user) headers.Authorization = `Bearer ${user.token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  log({
    method,
    path,
    user,
    status: res.status,
    ms: Math.round(performance.now() - started),
    data,
  });
  if (!res.ok) throw new ApiError(res.status);
  return data;
}

function log({ method, path, user, status, ms, data }) {
  const who = el('span', 'who');
  who.dataset.who = !user ? 'visitor' : user.role === 'Admin' ? 'admin' : '';
  who.dataset.name = user?.username ?? '';
  who.dataset.ms = ms;
  // Tokens are temporary, but there is no reason to show them.
  const json = JSON.stringify(
    data,
    (key, value) => (key === 'token' ? '…' : value),
    2,
  );
  const summary = el(
    'summary',
    '',
    el('span', '', method),
    el('span', 'path', `/api${path}`),
    el('span', status < 400 ? 'ok' : 'bad', String(status)),
    who,
  );
  const pre = el('pre', '', json);
  pre.tabIndex = 0;
  $('log').prepend(el('li', '', el('details', '', summary, pre)));
  labelLog();
}

function labelLog() {
  for (const who of document.querySelectorAll('.who')) {
    const name = who.dataset.who
      ? texts[lang][who.dataset.who]
      : who.dataset.name;
    who.textContent = `${name}, ${who.dataset.ms} ms`;
  }
  $('log-empty').hidden = $('log').childElementCount > 0;
}

const actions = {
  async start() {
    // A fresh session each time: tokens last an hour.
    state.session = await call('POST', '/demo/session');
    const day = 24 * 60 * 60 * 1000;
    const tournament = await call('POST', '/tournaments', state.session.admin, {
      name: `${texts[lang].cup} ${crypto.randomUUID().slice(0, 8)}`,
      description: 'Demo',
      startDate: new Date(Date.now() + day).toISOString(),
      endDate: new Date(Date.now() + 2 * day).toISOString(),
      maxParticipants: state.session.players.length,
    });
    Object.assign(state, {
      step: 'created',
      id: tournament.id,
      joined: new Set(),
      matches: [],
      scores: new Map(),
      saved: new Set(),
      board: [],
    });
  },
  async created() {
    // One at a time, so the limit of players is respected.
    for (const player of state.session.players) {
      if (state.joined.has(player.username)) continue;
      await call('POST', `/tournaments/${state.id}/join`, player);
      state.joined.add(player.username);
      renderStage();
    }
    state.step = 'joined';
  },
  async joined() {
    const { matches } = await call(
      'POST',
      `/tournaments/${state.id}/organize-matches`,
      state.session.admin,
    );
    state.matches = matches;
    for (const { id } of matches) {
      const winner = Math.random() < 0.5 ? 0 : 1;
      const scores = [
        Math.floor(Math.random() * 2),
        Math.floor(Math.random() * 2),
      ];
      scores[winner] = 2 + Math.floor(Math.random() * 2);
      state.scores.set(id, scores.map(String));
    }
    state.step = 'drawn';
  },
  async drawn() {
    const valid = [...state.scores.values()]
      .flat()
      .every((s) => /^\d{1,3}$/.test(s));
    if (!valid) return void (message = 'invalid');
    for (const { id } of state.matches) {
      if (state.saved.has(id)) continue;
      const [player1Score, player2Score] = state.scores.get(id).map(Number);
      await call(
        'POST',
        `/matches/${id}/register-result`,
        state.session.admin,
        { player1Score, player2Score },
      );
      state.saved.add(id);
    }
    state.board = await call(
      'GET',
      `/tournaments/${state.id}/leaderboard`,
      state.session.players[0],
    );
    state.step = 'done';
  },
  done: () => actions.start(),
};

async function run(action, { moveFocus }) {
  message = '';
  setBusy(true);
  try {
    await action();
  } catch (error) {
    message = error.status === 429 ? 'busy' : 'failed';
    // The tournament or the session expired: start over.
    if ([401, 404].includes(error.status)) state.step = 'start';
  }
  setBusy(false);
  render();
  if (moveFocus && !message) $('stage-title').focus({ preventScroll: true });
}

function setBusy(busy) {
  $('next').disabled = busy;
  $('probe').disabled = busy;
  for (const input of document.querySelectorAll('.matches input'))
    input.disabled = busy;
}

function renderStage() {
  const t = texts[lang];
  const stage = $('stage');
  if (state.step === 'drawn') {
    const list = el('ul', 'matches');
    for (const { id, player1, player2 } of state.matches) {
      const input = (player, index) => {
        const node = el('input');
        node.inputMode = 'numeric';
        node.maxLength = 3;
        node.value = state.scores.get(id)[index];
        node.setAttribute('aria-label', t.score(player.username));
        node.addEventListener(
          'input',
          () => (state.scores.get(id)[index] = node.value.trim()),
        );
        return node;
      };
      list.append(
        el(
          'li',
          '',
          el('span', '', player1.username),
          input(player1, 0),
          el('i', '', 'vs'),
          input(player2, 1),
          el('span', '', player2.username),
        ),
      );
    }
    return stage.replaceChildren(list);
  }
  if (state.step === 'done') {
    const head = el(
      'thead',
      '',
      el('tr', '', el('th', '', t.player), el('th', '', t.wins)),
    );
    const rows = state.board.map(({ user, wins }) =>
      el(
        'tr',
        wins ? 'won' : '',
        el('td', '', user.username),
        el('td', '', String(wins)),
      ),
    );
    return stage.replaceChildren(
      el('table', 'board', head, el('tbody', '', ...rows)),
    );
  }
  const names = state.session?.players.map((p) => p.username) ?? [
    'Nova',
    'Rayo',
    'Lince',
    'Puma',
    'Eco',
    'Vega',
  ];
  stage.replaceChildren(
    el(
      'ul',
      'players',
      ...names.map((n) =>
        el('li', state.step !== 'start' && state.joined.has(n) ? 'in' : '', n),
      ),
    ),
  );
}

function render() {
  const t = texts[lang];
  document.documentElement.lang = lang;
  document.title = `eSports Arena API: ${t.title}`;
  for (const node of document.querySelectorAll('[data-t]'))
    node.textContent = t[node.dataset.t];
  for (const button of document.querySelectorAll('[data-lang]'))
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  const [title, text, label] = t[state.step];
  $('stage-title').textContent = title;
  $('stage-text').textContent = text;
  $('next').textContent = label;
  $('probe').hidden = state.step === 'start';
  $('message').textContent = message ? t[message] : '';
  renderStage();
  labelLog();
}

$('next').addEventListener('click', () =>
  run(actions[state.step], { moveFocus: true }),
);
$('probe').addEventListener('click', () =>
  run(
    async () => {
      try {
        await call(
          'DELETE',
          `/tournaments/${state.id}`,
          state.session.players[0],
        );
      } catch (error) {
        if (error.status !== 403) throw error;
        message = 'denied';
      }
    },
    { moveFocus: false },
  ),
);
for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => {
    lang = button.dataset.lang;
    history.replaceState(null, '', `?lang=${lang}`);
    render();
    if ($('next').disabled) setBusy(true);
  });
}
render();
setBusy(false);
