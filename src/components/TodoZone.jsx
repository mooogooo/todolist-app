import { memo, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { zoneOf } from '../hooks/skillOrder';
import { DragPreview } from './dragPreview';
import TodoItem from './TodoItem';

function useSlide(list, cards, dragging) {
  const positions = useRef(new Map());
  useLayoutEffect(() => {
    const next = new Map();
    const animate = dragging && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const node of list.current.children) {
      const top = node.offsetTop;
      next.set(node, top);
      const previous = positions.current.get(node);
      if (!animate || previous == null || previous === top || node.hasAttribute('data-placeholder')) continue;
      // Retarget from the current visual position even during rapid reversals.
      const transform = getComputedStyle(node).transform;      const offset = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
      node.getAnimations().forEach(animation => animation.cancel());
      node.animate([
        { transform: 'translateY(' + (previous - top + offset) + 'px)' },
        { transform: 'translateY(0)' },
      ], { duration: 180, easing: 'cubic-bezier(.2,.8,.25,1)' });
    }
    positions.current = next;
  }, [list, cards, dragging]);
}

function TodoZone({ title, status, onDelete, onEdit, hideHeader = false }) {
  const { skills, active, preview } = useContext(DragPreview);
  const cards = useMemo(() => {
    const items = skills.filter(card => zoneOf(card) === status && (!preview?.status || card !== active));
    if (active && preview.status === status) {
      const index = items.findIndex(card => card.id === preview.beforeId);
      items.splice(index < 0 ? items.length : index, 0, active);
    }
    return items;
  }, [skills, active, preview, status]);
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
          {cards.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-app-text-muted/50">
              <span className="font-bold text-xs tracking-widest uppercase opacity-25">Empty Slot</span>
            </div>
          ) : cards.map((todo, index) => (
            <TodoItem key={todo.id} todo={todo} index={index} placeholder={todo === active}
              onDelete={onDelete} onEdit={onEdit} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default memo(TodoZone);
