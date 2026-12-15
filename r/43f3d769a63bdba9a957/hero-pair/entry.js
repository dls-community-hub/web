(() => {
  const view = document.querySelector('#hero-pair');
  const owned = view?.querySelector('#hp-my-heroes');
  const auto = view?.querySelector('.hp-auto-entry');
  if (!owned || !auto) return;

  const examples = [view.querySelector('#hp-auto-example'), view.querySelector('#squad-demo')].filter(Boolean);
  const shared = view.querySelector('#hp-troop-type')?.closest('.catalog-pick');
  const manual = view.querySelector('[data-hp-type-result]')?.parentElement;
  for (const item of [owned, auto]) item.dataset.pairEntry = 'owned';
  for (const item of examples) item.dataset.pairEntry = 'example';
  for (const item of [shared, manual].filter(Boolean)) item.dataset.pairEntry = 'compare';
  for (const item of view.querySelectorAll(':scope > [data-hp-form], :scope > [data-hp-result]')) {
    item.dataset.pairEntry = 'compare';
  }
  const legacyNote = view.lastElementChild;
  if (legacyNote?.matches('.block') && !legacyNote.dataset.pairEntry) legacyNote.dataset.pairEntry = 'compare';

  const entry = document.createElement('div');
  entry.className = 'tool-tabs';
  entry.setAttribute('role', 'group');
  entry.setAttribute('aria-label', 'Способ подбора пары');
  auto.before(entry);
  auto.after(owned);
  view.querySelector('[data-hp-show-auto-example]')?.setAttribute('hidden', '');
  const modes = new Map([
    ['owned', 'Из моих героев'],
    ['example', 'Посмотреть пример'],
    ['manual', 'Сравнить вручную'],
  ]);
  const activate = mode => {
    view.dataset.pairMode = mode;
    for (const button of entry.children) {
      button.setAttribute('aria-pressed', String(button.dataset.pairMode === mode));
    }
    if (mode === 'example') {
      const first = examples[0];
      if (first) first.open = true;
    }
  };
  for (const [mode, label] of modes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.pairMode = mode;
    button.addEventListener('click', () => activate(mode));
    entry.append(button);
  }
  view.addEventListener('click', event => {
    if (event.target.closest('[data-hp-go-manual]')) activate('manual');
  }, true);
  document.addEventListener('click', event => {
    if (event.target.closest('[data-hp-open-owned]')) activate('owned');
  }, true);
  activate('owned');
})();
