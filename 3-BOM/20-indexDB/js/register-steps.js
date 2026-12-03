'use strict';

/* =====================================================
   01. APPLICATION CONFIG
===================================================== */

const APP_CONFIG = {
  storageKey: 'armin-user-management-v1',

  animation: {
    liftDuration: 190,
    settleDuration: 760,
  },

  initialUsers: [
    {
      id: 1,
      name: 'Armin',
      family: 'Abdi',
      age: 24,
      city: 'Javanroud',
    },
  ],
};

/* =====================================================
   02. APPLICATION INITIALIZATION
===================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector) => document.querySelector(selector);

  const elements = {
    form: $('#registerForm'),

    deck: $('#cardDeck'),

    accountCard: $('#accountCard'),
    detailsCard: $('#detailsCard'),

    nextButton: $('#nextButton'),
    backButton: $('#backButton'),
    submitButton: $('#submitButton'),

    stepCounter: $('#stepCounter'),
    progressBar: $('#progressBar'),

    labelAccount: $('#labelAccount'),
    labelDetails: $('#labelDetails'),

    formMessage: $('#formMessage'),

    usersBody: $('#usersBody'),
    usersCount: $('#usersCount'),
    directoryCount: $('#directoryCount'),

    emptyState: $('#emptyState'),
  };

  /* =================================================
       03. DOM VALIDATION
    ================================================= */

  const requiredElements = [
    'form',
    'deck',
    'accountCard',
    'detailsCard',
    'nextButton',
    'backButton',
    'submitButton',
    'usersBody',
    'usersCount',
    'directoryCount',
  ];

  const missingElements = requiredElements.filter((key) => !elements[key]);

  if (missingElements.length > 0) {
    console.error('Application initialization failed. Missing elements:', missingElements);

    return;
  }

  /* =================================================
       04. APPLICATION STATE
    ================================================= */

  const state = {
    currentStep: 0,

    isAnimating: false,
    isSubmitting: false,

    users: [],
  };

  const cards = [elements.accountCard, elements.detailsCard];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* =================================================
       05. HELPERS
    ================================================= */

  function delay(milliseconds) {
    return new Promise((resolve) => {
      window.setTimeout(resolve, milliseconds);
    });
  }

  function setFeedback(message, type = 'success') {
    elements.formMessage.textContent = message;

    elements.formMessage.classList.toggle('is-error', type === 'error');
  }

  function clearFeedback() {
    elements.formMessage.textContent = '';

    elements.formMessage.classList.remove('is-error');
  }

  function getFieldValue(id) {
    const field = document.getElementById(id);

    return field ? field.value.trim() : '';
  }

  function setCardInert(card, disabled) {
    card.inert = disabled;

    card.setAttribute('aria-hidden', disabled ? 'true' : 'false');
  }

  /* =================================================
       06. STORAGE
       Only public directory information is stored.
    ================================================= */

  function normalizeUser(user) {
    if (!user || typeof user !== 'object') {
      return null;
    }

    const id = Number(user.id);
    const age = Number(user.age);

    const name = String(user.name || '').trim();
    const family = String(user.family || '').trim();
    const city = String(user.city || '').trim();

    if (
      !Number.isInteger(id) ||
      id < 1 ||
      !Number.isInteger(age) ||
      age < 1 ||
      age > 120 ||
      !name ||
      !family ||
      !city
    ) {
      return null;
    }

    return {
      id,
      name,
      family,
      age,
      city,
    };
  }

  function loadUsers() {
    try {
      const saved = localStorage.getItem(APP_CONFIG.storageKey);

      if (saved === null) {
        return APP_CONFIG.initialUsers.map((user) => ({ ...user }));
      }

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) {
        throw new Error('Stored user data is invalid.');
      }

      return parsed.map(normalizeUser).filter(Boolean);
    } catch (error) {
      console.warn('Could not load stored users. Using initial data.', error);

      return APP_CONFIG.initialUsers.map((user) => ({ ...user }));
    }
  }

  function saveUsers() {
    try {
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state.users));

      return true;
    } catch (error) {
      console.warn('User data could not be saved.', error);

      return false;
    }
  }

  /* =================================================
       07. USER TABLE
    ================================================= */

  function createTableCell(label, value) {
    const cell = document.createElement('td');

    cell.dataset.label = label;
    cell.textContent = String(value);

    return cell;
  }

  function renderUsers() {
    const fragment = document.createDocumentFragment();

    for (const user of state.users) {
      const row = document.createElement('tr');

      row.append(
        createTableCell('ID', user.id),
        createTableCell('NAME', user.name),
        createTableCell('FAMILY', user.family),
        createTableCell('AGE', user.age),
        createTableCell('CITY', user.city),
      );

      fragment.appendChild(row);
    }

    elements.usersBody.replaceChildren(fragment);

    const count = state.users.length;

    const formattedCount = String(count).padStart(2, '0');

    elements.usersCount.textContent = formattedCount;

    elements.directoryCount.textContent = `${formattedCount} RECORD${count === 1 ? '' : 'S'}`;

    elements.emptyState.hidden = count !== 0;
  }

  function getNextUserId() {
    return (
      state.users.reduce((maximum, user) => {
        return Math.max(maximum, Number(user.id) || 0);
      }, 0) + 1
    );
  }

  /*
       Current storage implementation: localStorage.

       Later, replace this function with an API request
       when a backend is available.
    */

  async function createUserRecord(userData) {
    const record = normalizeUser({
      id: getNextUserId(),
      ...userData,
    });

    if (!record) {
      throw new Error('Invalid user information.');
    }

    state.users.push(record);

    const persisted = saveUsers();

    renderUsers();

    return {
      user: record,
      persisted,
    };
  }

  /* =================================================
       08. PROGRESS
    ================================================= */

  function updateProgress(step) {
    state.currentStep = step;

    elements.stepCounter.innerHTML = step === 0 ? '01 <span>/ 02</span>' : '02 <span>/ 02</span>';

    elements.progressBar.style.width = step === 0 ? '0%' : '100%';

    elements.labelAccount.classList.toggle('current', step === 0);

    elements.labelDetails.classList.toggle('current', step === 1);
  }

  /* =================================================
       09. STEP VALIDATION
    ================================================= */

  function validateCard(card) {
    const fields = card.querySelectorAll('input, select, textarea');

    for (const field of fields) {
      if (field.type !== 'password') {
        field.value = field.value.trim();
      }

      if (!field.checkValidity()) {
        field.reportValidity();
        field.focus();

        return false;
      }
    }

    return true;
  }

  /* =================================================
       10. CARD DECK TRANSITION
    ================================================= */

  async function switchStep(nextStep, options = {}) {
    const { keepMessage = false } = options;

    if (state.isAnimating || nextStep === state.currentStep || nextStep < 0 || nextStep >= cards.length) {
      return false;
    }

    state.isAnimating = true;

    elements.deck.classList.add('is-animating');

    const outgoing = cards[state.currentStep];
    const incoming = cards[nextStep];

    const reduced = reducedMotion.matches;

    /*
           Layer setup:
           current card stays in front during lift.
        */

    outgoing.style.zIndex = '5';
    incoming.style.zIndex = '1';

    if (!keepMessage) {
      clearFeedback();
    }

    /*
           Keep the next card inaccessible
           until it reaches the front.
        */

    setCardInert(outgoing, true);

    /*
           Phase 1:
           Lift the current card.
           The lower card starts rising.
        */

    if (!reduced) {
      outgoing.classList.add('is-lifting');

      incoming.classList.add('is-rising');

      await delay(APP_CONFIG.animation.liftDuration);
    }

    /*
           Phase 2:
           Switch the actual stack order.
        */

    outgoing.classList.remove('is-active', 'is-lifting');

    outgoing.classList.add('is-behind');

    incoming.classList.remove('is-behind', 'is-rising');

    incoming.classList.add('is-active');

    outgoing.style.zIndex = '1';
    incoming.style.zIndex = '5';

    /*
           Activate the new card.
        */

    setCardInert(outgoing, true);
    setCardInert(incoming, false);

    /*
           Update the progress indicator.
        */

    updateProgress(nextStep);

    /*
           Phase 3:
           Both cards settle into their final positions.
           Transform and box-shadow are animated together.
        */

    if (!reduced) {
      await delay(APP_CONFIG.animation.settleDuration);
    }

    /*
           Clean temporary styles.
        */

    outgoing.style.zIndex = '';
    incoming.style.zIndex = '';

    /*
           Complete the transition.
        */

    state.currentStep = nextStep;

    state.isAnimating = false;

    elements.deck.classList.remove('is-animating');

    /*
           Focus the new card heading.
           This avoids unexpectedly opening the mobile keyboard.
        */

    const heading = incoming.querySelector('.card-heading h3');

    if (heading) {
      heading.focus({
        preventScroll: true,
      });
    }

    return true;
  }

  /* =================================================
       11. NEXT / BACK
    ================================================= */

  async function goToNextStep() {
    if (state.currentStep !== 0 || state.isAnimating) {
      return;
    }

    if (!validateCard(elements.accountCard)) {
      return;
    }

    await switchStep(1);
  }

  async function goToPreviousStep() {
    if (state.currentStep !== 1 || state.isAnimating) {
      return;
    }

    await switchStep(0);
  }

  elements.nextButton.addEventListener('click', goToNextStep);

  elements.backButton.addEventListener('click', goToPreviousStep);

  /* =================================================
       12. READ FORM DATA
    ================================================= */

  function collectRegistrationData() {
    return {
      name: getFieldValue('name'),

      email: getFieldValue('email'),

      password: document.getElementById('password').value,

      family: getFieldValue('family'),

      age: Number(getFieldValue('age')),

      city: getFieldValue('city'),
    };
  }

  /* =================================================
       13. SUBMIT REGISTRATION
    ================================================= */

  async function submitRegistration() {
    if (state.currentStep !== 1 || state.isAnimating || state.isSubmitting) {
      return;
    }

    if (!validateCard(elements.detailsCard)) {
      return;
    }

    const data = collectRegistrationData();

    if (!data.name || !data.email || !data.password || !data.family || !data.city) {
      setFeedback('Please complete all required fields.', 'error');

      return;
    }

    if (!Number.isInteger(data.age) || data.age < 1 || data.age > 120) {
      document.getElementById('age').focus();

      setFeedback('Please enter a valid age.', 'error');

      return;
    }

    state.isSubmitting = true;

    elements.submitButton.disabled = true;

    const buttonLabel = elements.submitButton.querySelector('.button-label');

    const originalLabel = buttonLabel.textContent;

    buttonLabel.textContent = 'Saving...';

    try {
      /*
               Only public directory information is stored.

               Email and password are deliberately excluded
               from localStorage and the visible table.
            */

      const result = await createUserRecord({
        name: data.name,

        family: data.family,

        age: data.age,

        city: data.city,
      });

      /*
               Clear all form fields.
            */

      elements.form.reset();

      /*
               Return to the first card.
            */

      await switchStep(0, {
        keepMessage: true,
      });

      if (result.persisted) {
        setFeedback('User added successfully. Directory updated.');
      } else {
        setFeedback('User added to this session. Browser storage is unavailable.', 'error');
      }
    } catch (error) {
      console.error('Registration failed:', error);

      setFeedback('Something went wrong. Please try again.', 'error');
    } finally {
      state.isSubmitting = false;

      elements.submitButton.disabled = false;

      buttonLabel.textContent = originalLabel;
    }
  }

  /* =================================================
       14. FORM SUBMISSION
    ================================================= */

  elements.form.addEventListener('submit', async (event) => {
    event.preventDefault();

    /*
               Enter during the first step
               advances to the second step.
            */

    if (state.currentStep === 0) {
      await goToNextStep();

      return;
    }

    await submitRegistration();
  });

  /* =================================================
       15. INITIALIZATION
    ================================================= */

  function initializeUsers() {
    state.users = loadUsers();

    renderUsers();

    /*
           Initialize localStorage with the sample data
           only when the storage key does not exist.
        */

    try {
      const existing = localStorage.getItem(APP_CONFIG.storageKey);

      if (existing === null) {
        saveUsers();
      }
    } catch (error) {
      console.warn('Storage initialization skipped.', error);
    }
  }

  function initializeCards() {
    elements.accountCard.classList.add('is-active');
    elements.accountCard.classList.remove('is-behind');

    elements.detailsCard.classList.add('is-behind');
    elements.detailsCard.classList.remove('is-active');

    setCardInert(elements.accountCard, false);
    setCardInert(elements.detailsCard, true);

    updateProgress(0);
  }

  function initializeApplication() {
    initializeUsers();

    initializeCards();
  }

  initializeApplication();
});
