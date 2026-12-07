export type SelectOption = {
  value: string;
  label: string;
  code?: string;
  detail?: string;
};

type MenuState = {
  trigger: HTMLButtonElement;
  options: SelectOption[];
  activeIndex: number;
  onSelect: (value: string) => void;
};

export function createSelectMenu(menu: HTMLDivElement, checkTemplate: HTMLTemplateElement) {
  let state: MenuState | undefined;

  const setActive = (index: number) => {
    if (!state) return;
    const items = [...menu.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    if (!items.length) return;

    const clamped = (index + items.length) % items.length;
    state.activeIndex = clamped;

    for (const [i, item] of items.entries()) {
      item.toggleAttribute('data-active', i === clamped);
      if (i === clamped) item.scrollIntoView({ block: 'nearest' });
    }
  };

  const close = (restoreFocus = false) => {
    if (!state) return;
    const { trigger } = state;
    trigger.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    menu.replaceChildren();
    state = undefined;

    if (restoreFocus) trigger.focus();
  };

  const position = (trigger: HTMLButtonElement) => {
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 12;
    const maxW = Math.max(200, window.innerWidth - margin * 2);

    menu.style.setProperty('--menu-min-w', `${Math.round(rect.width)}px`);
    menu.style.setProperty('--menu-max-w', `${Math.round(maxW)}px`);
    menu.style.setProperty('--menu-left', '0px');
    menu.style.setProperty('--menu-top', '0px');
    menu.hidden = false;

    const menuRect = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < menuRect.height + gap && spaceAbove > spaceBelow;
    const top = openUp
      ? Math.max(margin, rect.top - menuRect.height - gap)
      : Math.min(window.innerHeight - menuRect.height - margin, rect.bottom + gap);
    const left = Math.min(
      Math.max(margin, rect.left),
      Math.max(margin, window.innerWidth - menuRect.width - margin),
    );

    menu.style.setProperty('--menu-top', `${Math.round(top)}px`);
    menu.style.setProperty('--menu-left', `${Math.round(left)}px`);
  };

  const open = (
    trigger: HTMLButtonElement,
    options: SelectOption[],
    selectedValue: string,
    onSelect: (value: string) => void,
  ) => {
    if (state?.trigger === trigger) {
      close(true);
      return;
    }

    close(false);

    const selectedIndex = Math.max(
      0,
      options.findIndex((o) => o.value === selectedValue),
    );
    state = { trigger, options, activeIndex: selectedIndex, onSelect };
    trigger.setAttribute('aria-expanded', 'true');

    const fragment = document.createDocumentFragment();

    for (const [i, opt] of options.entries()) {
      const li = document.createElement('button');
      li.type = 'button';
      const isSelected = opt.value === selectedValue;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(isSelected));
      li.dataset.value = opt.value;
      li.toggleAttribute('data-active', i === selectedIndex);
      li.className =
        'flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors hover:bg-mist data-active:bg-mist aria-selected:font-medium';

      const content = document.createElement('span');
      content.className = 'flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5';

      if (opt.code) {
        const codeEl = document.createElement('span');
        codeEl.className = 'font-medium font-mono text-black tabular-nums';
        codeEl.textContent = opt.code;
        content.append(codeEl);
      }

      const labelEl = document.createElement('span');
      labelEl.className = isSelected ? 'text-black' : 'text-black';
      labelEl.textContent = opt.label;
      content.append(labelEl);

      if (opt.detail) {
        const detailEl = document.createElement('span');
        detailEl.className = 'text-slate text-xs tabular-nums';
        detailEl.textContent = opt.detail;
        content.append(detailEl);
      }

      li.append(content);

      if (isSelected) {
        li.append(checkTemplate.content.cloneNode(true));
      }

      li.addEventListener('mouseenter', () => setActive(i));
      li.addEventListener('click', () => {
        const cb = state?.onSelect;
        close(true);
        cb?.(opt.value);
      });

      fragment.append(li);
    }

    menu.replaceChildren(fragment);
    position(trigger);
    setActive(selectedIndex);
  };

  document.addEventListener('click', (e) => {
    if (!state) return;
    const target = e.target as Node;
    if (menu.contains(target) || state.trigger.contains(target)) return;
    close(false);
  });

  document.addEventListener('keydown', (e) => {
    if (!state) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key === 'Tab') {
      close(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(state.activeIndex + 1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(state.activeIndex - 1);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      setActive(state.options.length - 1);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const picked = state.options[state.activeIndex];
      if (!picked) return;
      e.preventDefault();
      const cb = state.onSelect;
      close(true);
      cb?.(picked.value);
    }
  });

  window.addEventListener('resize', () => close(false));
  window.addEventListener(
    'scroll',
    (e) => {
      if (state && e.target !== menu) close(false);
    },
    true,
  );

  return { open, close };
}
