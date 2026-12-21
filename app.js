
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
  dialog: $('details'),
  applicationForm: $('application-form')
};

let all = null;
let opener = null;
let selectedInternshipId = null;

const API_URL = 'http://localhost:3000/api/internships';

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
  [item.mode, item.location].filter(Boolean).join(', ') ||
  'Not specified';

function fillSkills(listEl, skills) {
  const values =
    Array.isArray(skills) && skills.length
      ? skills
      : ['Not specified'];

  listEl.replaceChildren(
    ...values.map(skill => make('li', skill))
  );
}

async function loadInternships() {
  showState('loading');

  try {
    const response = await fetch(`${API_URL}?limit=100`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const body = await response.json();

    if (!Array.isArray(body.data)) {
      throw new Error('Invalid internship data format');
    }

    all = body.data;

    els.domain.replaceChildren(
      new Option('All domains', 'all')
    );

    for (const domain of Board.uniqueValues(all, 'domain')) {
      els.domain.add(new Option(domain, domain));
    }

    update();

  } catch (error) {
    console.error('Could not load internships:', error);
    showState('error');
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
  selectedInternshipId = item.id;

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

  els.applicationForm.reset();

  $('application-status').textContent = '';

  fillSkills($('d-skills'), item.skills);

  const submitButton = $('submit-application');

  submitButton.disabled = isClosed(item);

  if (isClosed(item)) {
    $('application-status').textContent =
      'Applications are closed for this internship.';
  }

  els.dialog.showModal();
}

async function submitApplication(event) {
  event.preventDefault();

  console.log('Application submit event triggered');

  const status = $('application-status');
  const submitButton = $('submit-application');

  if (!selectedInternshipId) {
    status.textContent = 'Please select an internship first.';
    return;
  }

  if (!els.applicationForm.reportValidity()) {
    status.textContent = 'Please complete all required fields correctly.';
    return;
  }

  const payload = {
    applicant_name: $('applicant-name').value.trim(),
    email: $('applicant-email').value.trim(),
    phone: $('applicant-phone').value.trim(),
    cover_message: $('cover-message').value.trim()
  };

  if (
    payload.applicant_name.length < 2 ||
    payload.applicant_name.length > 100
  ) {
    status.textContent = 'Name must contain 2 to 100 characters.';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    status.textContent = 'Please enter a valid email address.';
    return;
  }

  if (!/^\+?[0-9]{10,15}$/.test(payload.phone)) {
    status.textContent = 'Please enter a valid phone number.';
    return;
  }

  if (
    payload.cover_message.length < 10 ||
    payload.cover_message.length > 1000
  ) {
    status.textContent = 'Message must contain 10 to 1000 characters.';
    return;
  }

  submitButton.disabled = true;
  status.textContent = 'Submitting your application...';

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(selectedInternshipId)}/applications`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error?.message ||
        result.message ||
        'Application submission failed.'
      );
    }

    status.textContent =
      'Application submitted successfully!';

    els.applicationForm.reset();

  } catch (error) {
    console.error('Application error:', error);

    status.textContent =
      `${error.message} Please try again.`;

  } finally {
    submitButton.disabled = false;
  }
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
  await loadInternships();
}

// Search events
els.form.addEventListener('submit', event => {
  event.preventDefault();
});

els.form.addEventListener('input', update);
els.form.addEventListener('change', update);

$('clear').addEventListener('click', clearFilters);

// Application form submission
els.applicationForm.addEventListener(
  'submit',
  submitApplication
);

// Dialog close button
$('close').addEventListener('click', () => {
  els.dialog.close();
});

// Restore focus after dialog closes
els.dialog.addEventListener('close', () => {
  opener?.focus();
});

console.log('Internship Board JavaScript loaded');
console.log('Application form listener attached');

loadInternships();
