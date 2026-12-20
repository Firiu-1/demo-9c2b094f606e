'use strict';

const filters = [...document.querySelectorAll('.filter')];
const cards = [...document.querySelectorAll('[data-service]')];
const selected = new Set();
const selectedServices = document.querySelector('#selected-services');
const emptySelection = document.querySelector('#empty-selection');
const model = document.querySelector('#car-model');
const date = document.querySelector('#visit-date');
const total = document.querySelector('#total');
const telegram = document.querySelector('#telegram-link');
const editLink = document.querySelector('.booking-intro .text-link');
const telegramAddress = 'https://t.me/Firium_pro';
const today = new Date();
const localDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
date.min = localDate;
date.value = ''; 

const numberFormat = new Intl.NumberFormat('ru-RU');
const currency = value => numberFormat.format(value) + ' ₽';
const cardPrice = card => (card.dataset.from === 'true' ? 'от ' : '') + currency(Number(card.dataset.price));

function selectCategory(category) {
  for (const filter of filters) {
    const active = filter.dataset.category === category;
    filter.setAttribute('aria-pressed', String(active));
    document.getElementById(filter.dataset.category).hidden = !active;
  }
}

function updateTelegram(chosen) {
  if (!chosen.length) {
    telegram.removeAttribute('href');
    telegram.setAttribute('aria-disabled', 'true');
    telegram.setAttribute('tabindex', '-1');
    return;
  }

  const lines = [
    'Здравствуйте! Хочу записаться в «Поехали!».',
    '',
    'Услуги:',
    ...chosen.map(card => '• ' + card.dataset.name + ' — ' + cardPrice(card)),
    '',
    'Ориентировочная сумма: ' + total.textContent,
  ];
  if (model.value.trim()) lines.push('Автомобиль: ' + model.value.trim());
  if (date.value) lines.push('Желаемая дата: ' + date.value.split('-').reverse().join('.'));
  lines.push('Подскажите, пожалуйста, стоимость и доступное время.');
  telegram.href = telegramAddress + '?text=' + encodeURIComponent(lines.join('\n'));
  telegram.setAttribute('aria-disabled', 'false');
  telegram.removeAttribute('tabindex');
}

function selectedCards() {
  return cards.filter(card => selected.has(card.dataset.service));
}

function renderSelection() {
  const chosen = selectedCards();
  for (const card of cards) {
    const active = selected.has(card.dataset.service);
    const button = card.querySelector('.pick');
    button.setAttribute('aria-pressed', String(active));
    button.firstChild.nodeValue = active ? 'Выбрано ' : 'Выбрать ';
    button.querySelector('span').textContent = active ? '✓' : '+';
    card.classList.toggle('is-selected', active);
  }

  emptySelection.hidden = chosen.length > 0;
  selectedServices.replaceChildren();

  for (const card of chosen) {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const price = document.createElement('strong');
    const remove = document.createElement('button');

    name.textContent = card.dataset.name;
    price.textContent = cardPrice(card);
    remove.type = 'button';
    remove.className = 'remove-item';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Убрать услугу ' + card.dataset.name);
    remove.addEventListener('click', () => {
      const currentIndex = [...selectedServices.children].indexOf(row);
      selected.delete(card.dataset.service);
      renderSelection();
      const next = selectedServices.children[Math.min(currentIndex, selectedServices.children.length - 1)];
      if (next) next.querySelector('button').focus();
      else editLink.focus();
    });
    row.append(name, price, remove);
    selectedServices.append(row);
  }

  const amount = chosen.reduce((sum, card) => sum + Number(card.dataset.price), 0);
  const from = chosen.some(card => card.dataset.from === 'true') ? 'от ' : '';
  total.textContent = chosen.length ? '≈ ' + from + currency(amount) : '≈ 0 ₽';
  updateTelegram(chosen);
}

for (const filter of filters) {
  filter.addEventListener('click', () => selectCategory(filter.dataset.category));
}

for (const detail of document.querySelectorAll('.service-content details')) {
  const summary = detail.querySelector('summary');
  const content = summary.nextElementSibling;
  let animation;
  let closing = false;
  summary.addEventListener('click', event => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    const opening = !detail.open || closing;
    animation?.cancel();
    if (opening && !detail.open) detail.open = true;
    const from = detail.offsetHeight;
    const to = opening ? summary.offsetHeight + content.getBoundingClientRect().height +
      parseFloat(getComputedStyle(content).marginTop) + parseFloat(getComputedStyle(content).marginBottom) : summary.offsetHeight;
    closing = !opening;
    detail.style.overflow = 'hidden';
    animation = detail.animate({ height: [from + 'px', to + 'px'] }, { duration: 220, easing: 'ease-out' });
    animation.onfinish = () => {
      detail.open = opening;
      detail.style.overflow = '';
      closing = false;
      animation = null;
    };
  });
}

for (const card of cards) {
  card.querySelector('.pick').addEventListener('click', () => {
    const id = card.dataset.service;
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    renderSelection();
  });
}

model.addEventListener('input', () => updateTelegram(selectedCards()));
date.addEventListener('input', () => updateTelegram(selectedCards()));
telegram.addEventListener('click', event => {
  if (!selected.size) event.preventDefault();
});

renderSelection();

// На узком экране ссылки прячутся в меню; без JavaScript навигация остаётся видимой.
const menuToggle = document.querySelector('.menu-toggle');
const mainNavigation = document.querySelector('#main-navigation');
if (menuToggle && mainNavigation) {
  document.documentElement.classList.add('js-menu-ready');
  const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    mainNavigation.classList.remove('is-open');
  };
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mainNavigation.classList.toggle('is-open', open);
  });
  mainNavigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') { closeMenu(); menuToggle.focus(); }
  });
  window.matchMedia('(min-width: 831px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
}
