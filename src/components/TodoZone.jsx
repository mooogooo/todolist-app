import { memo, useContext, useLayoutEffect, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { DragPreview } from './dragPreview';
import TodoItem, { CardFace } from './TodoItem';
import { zoneOf } from '../hooks/skillOrder';

function useSlide(list, cards, dragging) {
  const positions = useRef(new Map());
  useLayoutEffect(() => {
    const next = new Map();
    const shifts = [];
    const animate = dragging && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Read layout before starting any animations, including on rapid reversals.
    for (const node of list.current.children) {
      const top = node.offsetTop;
      next.set(node, top);
      const previous = positions.current.get(node);
      if (!animate || previous == null || previous === top || node.hasAttribute('data-placeholder')) continue;
      const transform = getComputedStyle(node).transform;
      const offset = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
      shifts.push([node, previous - top + offset]);
    }
    for (const [node, delta] of shifts) {
      node.getAnimations().forEach(animation => animation.cancel());
      node.animate([
        { transform: `translateY(${delta}px)` },
        { transform: 'translateY(0)' },
      ], { duration: 150, easing: 'cubic-bezier(.2,.8,.25,1)' });
    }
    positions.current = next;
  }, [list, cards, dragging]);
}

const empty = [];

function TodoZone(props) {
  const { groups, active } = useContext(DragPreview);
  const cards = groups.get(props.status) ?? empty;
  return <ZoneContent {...props} cards={cards} active={active} />;
}

const ZoneContent = memo(function ZoneContent({ title, status, onDelete, onEdit, hideHeader, cards, active }) {
  const { isOver, setNodeRef, node } = useDroppable({ id: status, data: { cards } });
  useSlide(node, cards, Boolean(active));

  return (
    <div data-zone={status}
      className={`flex flex-col h-full min-h-0 w-full transition-colors duration-150 p-4 ${isOver ? 'zone-over' : ''}`}>
      {!hideHeader && (
        <div className="flex items-center justify-between mb-3 px-2">
          <h3 className="font-black text-sm tracking-wide uppercase text-app-text">{title}</h3>
          <span className="font-mono text-sm text-app-text-muted">{cards.length}</span>
        </div>
      )}
      <div className="flex-1 overflow-y-auto [overflow-anchor:none]">
        <div ref={setNodeRef} className="relative min-h-full space-y-3 py-1">
          <Cards cards={cards} status={status} active={active} onDelete={onDelete} onEdit={onEdit} />
        </div>
      </div>
    </div>
  );
});

const Cards = memo(function Cards({ cards, status, active, onDelete, onEdit }) {
  return cards.length === 0 ? (
    <div className="absolute inset-0 flex items-center justify-center text-app-text-muted/50">
      <span className="font-bold text-xs tracking-widest uppercase opacity-25">Empty Slot</span>
    </div>
  ) : cards.map((todo, index) => todo === active && zoneOf(todo) !== status ? (
    // Only the destination gap moves. Avoid repeatedly registering a new
    // draggable with the same ID as the overlay crosses columns.
    <div key={todo.id} data-placeholder>
      <CardFace todo={todo} />
    </div>
  ) : (
    <TodoItem key={todo.id} todo={todo} index={index} placeholder={todo === active}
      onDelete={onDelete} onEdit={onEdit} />
  ));
});

export default memo(TodoZone);
