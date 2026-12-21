
/* Loads internship data, renders cards, filters results and handles details. */
'use strict';

const $ = (id) => document.getElementById(id);

const els = {
  form: $('search'),
  q: $('q'),
  domain: $('domain'),
  count: $('count'),
  state: $('state'),
  list: $('list'),
  results: $('results'),
  template: $('card-template'),
  dialog: $('details')
};

let all = null;
let opener = null;

const make = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};

function formatDate(iso) {
  if (!iso) return 'Not specified';

  const date = new Date(`${iso}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) return 'Not specified';

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function isClosed(item) {
  if (item.applications_open === false) return true;
  if (!item.apply_by) return false;

  const end = new Date(`${item.apply_by}T23:59:59`);

  return !Number.isNaN(end.getTime()) && end < new Date();
}

const plural = (n, word) =>
  Number.isFinite(n)
    ? `${n} ${word}${n === 1 ? '' : 's'}`
    : 'Not specified';

const place = (item) =>
  [item.mode, item.location].filter(Boolean).join(', ') || 'Not specified';

function fillSkills(listEl, skills) {
  const values =
    Array.isArray(skills) && skills.length
      ? skills
      : ['Not specified'];

  listEl.replaceChildren(
    ...values.map((skill) => make('li', skill))
  );
}

async function loadInternships() {
  showState('loading');

  try {
    const response = await fetch('data/internships.json');

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const body = await response.json();

    if (!Array.isArray(body.internships)) {
      throw new Error('Invalid internship data format');
    }

    all = body.internships;

    els.domain.replaceChildren(
      new Option('All domains', 'all')
    );

    for (const domain of Board.uniqueValues(all, 'domain')) {
      els.domain.add(new Option(domain, domain));
    }

    update();
    return true;

  } catch (error) {
    console.error('Could not load internships:', error);
    showState('error');
    return false;
  }
}

function update() {
  if (!all) return;

  const { q, domain, mode } = els.form.elements;

  const shown = Board.filterInternships(all, {
    query: q.value,
    domain: domain.value,
    mode: mode.value
  });

  els.count.textContent = Board.countLabel(shown.length);

  showState(shown.length ? null : 'empty');

  els.list.replaceChildren(
    ...shown.map(createCard)
  );
}

function createCard(item) {
  const card = els.template.content.firstElementChild.cloneNode(true);

  const set = (selector, text) => {
    card.querySelector(selector).textContent = text;
  };

  const title = card.querySelector('h3');

  title.id = `title-${item.id}`;
  title.textContent = item.title || 'Untitled role';

  set('.domain', item.domain || 'General');
  set('.meta', place(item));
  set('.openings', plural(item.openings, 'opening'));

  set(
    '.deadline',
    isClosed(item)
      ? 'Applications closed'
      : `Apply by ${formatDate(item.apply_by)}`
  );

  card.classList.toggle('closed', isClosed(item));

  fillSkills(card.querySelector('.skills'), item.skills);

  const button = card.querySelector('button');

  button.setAttribute('aria-describedby', title.id);

  button.addEventListener('click', () => {
    openDetails(item, button);
  });

  return card;
}

function openDetails(item, button) {
  opener = button;

  $('d-title').textContent = item.title || 'Untitled role';

  $('d-summary').textContent =
    item.summary || 'No description provided.';

  const facts = {
    Organisation: item.organisation,
    Team: item.team,
    Domain: item.domain,
    'Work mode and location': place(item),
    Duration: plural(item.duration_weeks, 'week'),
    Openings: Number.isFinite(item.openings)
      ? String(item.openings)
      : '',
    'Apply by': formatDate(item.apply_by),
    Status: isClosed(item)
      ? 'Applications closed'
      : 'Applications open',
    Reference: item.id
  };

  $('d-facts').replaceChildren(
    ...Object.entries(facts).map(([label, value]) => {
      const row = document.createElement('div');

      row.append(
        make('dt', label),
        make('dd', value || 'Not specified')
      );

      return row;
    })
  );

  fillSkills($('d-skills'), item.skills);

  els.dialog.showModal();
}

function clearFilters() {
  els.form.reset();
  update();
  els.q.focus();
}

function showState(state) {
  els.state.hidden = state === null;
  els.state.className = `state ${state || ''}`;

  els.list.setAttribute(
    'aria-busy',
    String(state === 'loading')
  );

  els.state.replaceChildren();

  if (!state) return;

  if (state !== 'empty') {
    els.count.textContent = '';
    els.list.replaceChildren();
  }

  const messages = {
    loading: ['Loading internships…'],

    empty: [
      'No internships match.',
      'Try a different word, domain or work mode.',
      'Clear filters',
      clearFilters
    ],

    error: [
      'We could not load internships.',
      'Check your connection, then try again.',
      'Retry',
      retry
    ]
  };

  const [heading, hint, label, action] = messages[state];

  els.state.append(make('h3', heading));

  if (hint) {
    els.state.append(make('p', hint));
  }

  if (label) {
    const button = make('button', label);

    button.type = 'button';
    button.className = 'btn';

    button.addEventListener('click', action);

    els.state.append(button);
  }
}

async function retry() {
  els.results.focus();

  if (!(await loadInternships())) {
    els.state.querySelector('button')?.focus();
  }
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
});

els.form.addEventListener('input', update);
els.form.addEventListener('change', update);

$('clear').addEventListener('click', clearFilters);

$('close').addEventListener('click', () => {
  els.dialog.close();
});

els.dialog.addEventListener('click', (event) => {
  if (event.target !== els.dialog) return;

  const box = els.dialog.getBoundingClientRect();

  const outside =
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom;

  if (outside) {
    els.dialog.close();
  }
});

els.dialog.addEventListener('close', () => {
  opener?.focus();
});

loadInternships();
