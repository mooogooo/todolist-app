import { createContext } from 'react';

export const BoardGroups = createContext(null);

// Card nodes stay mounted in their original order until release. Transforms
// move their painted positions without changing the layout used for hit tests.
export function startPreview(board, source, pointer) {
  const rect = source.getBoundingClientRect();
  const floating = source.firstElementChild.cloneNode(true);
  floating.inert = true;
  floating.classList.add('floating-card');
  Object.assign(floating.style, {
    left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px',
  });
  document.body.append(floating);
  board.classList.add('board-dragging');
  source.setAttribute('data-origin', '');

  const zones = Array.from(board.querySelectorAll('[data-zone]'), zone => {
    const list = zone.querySelector('[data-list]');
    const gap = list.querySelector('[data-gap]');
    const style = getComputedStyle(list);
    const spacing = parseFloat(style.rowGap);
    const padding = parseFloat(style.paddingTop);
    const cards = Array.from(list.querySelectorAll('[data-card-id]'))
      .filter(node => node !== source)
      .map(node => ({ node, initial: node.offsetTop, height: node.offsetHeight }));
    return { zone, list, gap, spacing, padding, cards, viewport: list.parentElement };

  });

  let x = pointer.clientX;
  let y = pointer.clientY;
  let current;
  let index = -1;
  let frame;
  let height = rect.height;
  const heights = new Map([[Math.round(rect.width), rect.height]]);

  function clear() {
    if (!current) return;
    current.zone.classList.remove('zone-over');
    current.gap.removeAttribute('data-placeholder');
    current.gap.removeAttribute('style');
    for (const { node } of current.cards) node.style.removeProperty('transform');
    current = null;
    index = -1;
  }

  function update() {
    const hit = document.elementFromPoint(x, y)?.closest('[data-zone]');
    const next = zones.find(item => item.zone === hit);
    if (current !== next) {
      clear();
      if (!next) return;
      current = next;
      // Measure the dragged text only once per column width (Inbox is wider).
      const width = current.list.clientWidth;
      if (!heights.has(width)) {
        floating.style.width = width + 'px';
        heights.set(width, floating.offsetHeight);
        floating.style.width = rect.width + 'px';
      }
      height = heights.get(width);
    }
    if (!current) return;
    const { zone, list, cards, gap, spacing } = current;
    const localY = y - list.getBoundingClientRect().top;
    let top = current.padding;
    let insert = 0;
    const size = height + spacing;
    for (const card of cards) {
      const h = card.height;
      // Keep the gap open until the pointer passes a visible sibling's middle.
      const shift = index < 0 ? card.initial - top : insert >= index ? size : 0;
      if (localY < top + shift + h / 2) break;
      top += h + spacing;
      insert++;
    }
    if (index === insert) return;
    index = insert;
    zone.classList.add('zone-over');
    gap.style.height = height + 'px';
    gap.style.transform = `translateY(${top}px)`;
    gap.setAttribute('data-placeholder', '');
    const origin = list.contains(source) ? source.offsetTop : Infinity;
    cards.forEach(({ node, initial }, i) => {
      const remove = initial > origin ? rect.height + spacing : 0;
      const delta = (i >= index ? size : 0) - remove;
      node.style.transform = delta ? `translateY(${delta}px)` : '';
    });
  }

  function paint() {
    frame = null;
    update();
    if (!current) return;
    const { viewport } = current;
    const local = viewport.scrollHeight > viewport.clientHeight;
    const scroller = local ? viewport : document.scrollingElement;
    const bounds = local ? viewport.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight, height: window.innerHeight };
    const edge = Math.min(48, bounds.height / 5);
    const speed = Math.max(-12, Math.min(12,
      Math.max(0, y - bounds.bottom + edge) - Math.max(0, bounds.top + edge - y)));
    const previous = scroller.scrollTop;
    if (speed) scroller.scrollTop += speed;
    if (previous !== scroller.scrollTop) schedule();
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(paint);
  }

  function move(point) {
    x = point.x;
    y = point.y;
    floating.style.transform = `translate3d(${x - pointer.clientX}px,${y - pointer.clientY}px,0)`;
    schedule();
  }

  // A quick flick can cross the activation threshold and release before
  // another move event arrives. Use the release coordinates for the final gap.
  function release(event) {
    const point = event.changedTouches?.[0] ?? event;
    if (x !== point.clientX || y !== point.clientY) {
      x = point.clientX;
      y = point.clientY;
      schedule();
    }
  }

  update();
  window.addEventListener('mouseup', release, true);
  window.addEventListener('touchend', release, true);
  window.addEventListener('scroll', schedule, true);
  return {
    move,
    target() {
      if (frame != null) update();
      if (current) return {
        status: current.zone.dataset.zone,
        before: current.cards[index]?.node.dataset.cardId,
      };
    },
    dispose() {
      window.removeEventListener('mouseup', release, true);
      window.removeEventListener('touchend', release, true);
      window.removeEventListener('scroll', schedule, true);
      cancelAnimationFrame(frame);
      clear();
      floating.remove();
      source.removeAttribute('data-origin');
      board.classList.remove('board-dragging');
    },
  };
}
