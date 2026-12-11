// 8-bit 像素风自定义下拉选择栏组件（无侵入渐进增强所有 select.px-select）
// 保留原生 <select> 的 id/value/change 事件，确保各业务视图筛选逻辑零改动兼容

let activeState = null; // { wrap, select, trigger, menu, highlightIdx, onClose }
let globalSfx = null;
let globalBound = false;

function escapeText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function closeAllPixelSelects({ restoreFocus = false } = {}) {
  if (!activeState) return;
  const { wrap, trigger, menu } = activeState;
  activeState = null;
  wrap.classList.remove('is-open');
  trigger.setAttribute('aria-expanded', 'false');
  if (menu && menu.parentNode) {
    menu.remove();
  }
  if (restoreFocus && trigger.isConnected) {
    trigger.focus();
  }
}

function positionMenu(trigger, menu) {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const maxMenuH = 260;
  const width = Math.min(window.innerWidth - margin * 2, Math.max(rect.width, 138));
  let left = rect.left;
  if (left + width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - margin - width);
  }
  if (left < margin) left = margin;

  menu.style.width = `${Math.round(width)}px`;
  menu.style.left = `${Math.round(left)}px`;

  const menuH = Math.min(maxMenuH, menu.scrollHeight + 8);
  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;

  if (spaceBelow < menuH && spaceAbove > spaceBelow) {
    const availH = Math.max(96, Math.min(maxMenuH, spaceAbove - 4));
    menu.style.maxHeight = `${Math.round(availH)}px`;
    const actualH = Math.min(availH, menu.scrollHeight + 8);
    menu.style.top = `${Math.max(margin, Math.round(rect.top - actualH - 4))}px`;
    menu.classList.add('is-flipped');
  } else {
    const availH = Math.max(96, Math.min(maxMenuH, spaceBelow - 4));
    menu.style.maxHeight = `${Math.round(availH)}px`;
    menu.style.top = `${Math.round(rect.bottom + 4)}px`;
    menu.classList.remove('is-flipped');
  }
}

function updateMenuHighlight(idx) {
  if (!activeState) return;
  const items = [...activeState.menu.querySelectorAll('.px-select-option:not(:disabled)')];
  if (items.length === 0) return;
  const next = ((idx % items.length) + items.length) % items.length;
  activeState.highlightIdx = next;
  items.forEach((btn, i) => {
    btn.classList.toggle('is-highlighted', i === next);
  });
  items[next]?.scrollIntoView({ block: 'nearest' });
}

function openPixelSelect(wrap, select, trigger, syncTrigger) {
  if (select.disabled) return;
  const wasSame = activeState && activeState.select === select;
  closeAllPixelSelects();
  if (wasSame) return;

  globalSfx?.playClick();

  const menu = document.createElement('div');
  menu.className = 'px-select-menu';
  menu.setAttribute('role', 'listbox');
  const labelText = select.getAttribute('aria-label') || select.id || '筛选选项';
  menu.setAttribute('aria-label', labelText);

  const options = [...select.options];
  const currentVal = select.value;
  let selectedIdx = Math.max(0, options.findIndex(o => o.value === currentVal));

  menu.innerHTML = options.map((opt, idx) => {
    const isSel = opt.value === currentVal;
    const isDisabled = opt.disabled;
    return `
      <button
        type="button"
        class="px-select-option${isSel ? ' is-selected' : ''}${idx === selectedIdx ? ' is-highlighted' : ''}"
        role="option"
        aria-selected="${isSel ? 'true' : 'false'}"
        data-opt-value="${escapeText(opt.value)}"
        ${isDisabled ? 'disabled' : ''}
      >
        <span class="px-opt-cursor" aria-hidden="true">▶</span>
        <span class="px-opt-text">${escapeText(opt.textContent)}</span>
        <span class="px-opt-check" aria-hidden="true">${isSel ? '✓' : ''}</span>
      </button>
    `;
  }).join('');

  document.body.appendChild(menu);
  wrap.classList.add('is-open');
  trigger.setAttribute('aria-expanded', 'true');
  positionMenu(trigger, menu);

  // 自动滚动至当前选中项
  const selBtn = menu.querySelector('.px-select-option.is-selected');
  selBtn?.scrollIntoView({ block: 'nearest' });

  activeState = { wrap, select, trigger, menu, highlightIdx: selectedIdx, syncTrigger };

  menu.querySelectorAll('.px-select-option').forEach((btn, idx) => {
    btn.addEventListener('pointerenter', () => {
      if (activeState?.menu === menu) {
        activeState.highlightIdx = idx;
        menu.querySelectorAll('.px-select-option').forEach((b, i) => {
          b.classList.toggle('is-highlighted', i === idx);
        });
      }
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const nextVal = btn.getAttribute('data-opt-value') ?? '';
      const changed = select.value !== nextVal;
      globalSfx?.playClick();
      closeAllPixelSelects({ restoreFocus: !changed });
      if (changed) {
        select.value = nextVal;
        syncTrigger();
        select.dispatchEvent(new Event('change', { bubbles: true }));
        if (trigger.isConnected) trigger.focus();
      }
    });
  });
}

function bindGlobalListeners() {
  if (globalBound) return;
  globalBound = true;

  document.addEventListener('pointerdown', (e) => {
    if (!activeState) return;
    if (activeState.wrap.contains(e.target) || activeState.menu.contains(e.target)) return;
    closeAllPixelSelects();
  }, true);

  window.addEventListener('keydown', (e) => {
    if (!activeState) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAllPixelSelects({ restoreFocus: true });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      updateMenuHighlight(activeState.highlightIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      updateMenuHighlight(activeState.highlightIdx - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      const items = [...activeState.menu.querySelectorAll('.px-select-option:not(:disabled)')];
      items[activeState.highlightIdx]?.click();
    } else if (e.key === 'Tab') {
      closeAllPixelSelects();
    }
  }, true);

  window.addEventListener('resize', () => {
    if (!activeState) return;
    if (!activeState.trigger.isConnected) {
      closeAllPixelSelects();
      return;
    }
    positionMenu(activeState.trigger, activeState.menu);
  });

  // 弹窗正文滚动时关闭展开列表，避免浮层脱离触发器
  document.addEventListener('scroll', (e) => {
    if (!activeState) return;
    if (activeState.menu.contains(e.target)) return;
    closeAllPixelSelects();
  }, true);
}

export function upgradePixelSelects(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  bindGlobalListeners();

  const selects = root.querySelectorAll('select.px-select:not([data-px-upgraded="1"])');
  selects.forEach(select => {
    select.dataset.pxUpgraded = '1';

    const wrap = document.createElement('div');
    wrap.className = 'px-select-box';
    if (select.style.width === '100%' || select.classList.contains('px-select-block')) {
      wrap.classList.add('px-select-block');
    }

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'px-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.getAttribute('aria-label')) {
      trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
    }
    if (select.title) trigger.title = select.title;
    if (select.disabled) trigger.disabled = true;

    trigger.innerHTML = `
      <span class="px-select-led" aria-hidden="true"></span>
      <span class="px-select-label"></span>
      <span class="px-select-arrow-cap" aria-hidden="true">
        <svg class="px-select-arrow-svg" width="10" height="8" viewBox="0 0 10 8" shape-rendering="crispEdges">
          <rect x="1" y="1" width="8" height="2" fill="currentColor"></rect>
          <rect x="3" y="3" width="4" height="2" fill="currentColor"></rect>
          <rect x="4" y="5" width="2" height="2" fill="currentColor"></rect>
        </svg>
      </span>
    `;

    const labelEl = trigger.querySelector('.px-select-label');

    const syncTrigger = () => {
      const opt = select.options[select.selectedIndex] || select.options[0];
      labelEl.textContent = opt ? opt.textContent : '';
      const isFiltered = Boolean(select.value && select.value !== 'all' && select.selectedIndex > 0);
      wrap.classList.toggle('is-filtered', isFiltered);
      trigger.disabled = select.disabled;
    };

    const parent = select.parentNode;
    if (!parent) return;
    parent.insertBefore(wrap, select);
    wrap.appendChild(select);
    wrap.appendChild(trigger);

    select.classList.add('px-select-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    syncTrigger();

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openPixelSelect(wrap, select, trigger, syncTrigger);
    });

    trigger.addEventListener('keydown', (e) => {
      if (activeState?.select === select) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPixelSelect(wrap, select, trigger, syncTrigger);
      }
    });

    select.addEventListener('change', syncTrigger);
  });
}

export function initPixelSelectObserver(roots = [], { sfx } = {}) {
  globalSfx = sfx || globalSfx;
  bindGlobalListeners();

  roots.filter(Boolean).forEach(root => {
    upgradePixelSelects(root);
    const observer = new MutationObserver(() => {
      if (activeState && !activeState.trigger.isConnected) {
        closeAllPixelSelects();
      }
      upgradePixelSelects(root);
    });
    observer.observe(root, { childList: true, subtree: true });
  });
}
