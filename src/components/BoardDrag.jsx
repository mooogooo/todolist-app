import { useState } from 'react';
import { DndContext, DragOverlay, defaultDropAnimationSideEffects, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { DragPreview, findGap } from './dragPreview';
import { CardFace } from './TodoItem';

const drop = {
  duration: 200,
  easing: 'cubic-bezier(.2,.8,.25,1)',
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: '0' } },
    className: { dragOverlay: 'settling' },
  }),
  // Inbox and the grid have different widths. Let text wrap at its new size.
  keyframes({ transform, active, dragOverlay }) {
    const frame = ({ x, y }, rect) => ({
      transform: `translate3d(${x}px,${y}px,0)`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    return [frame(transform.initial, dragOverlay.rect), frame(transform.final, active.rect)];
  },
};
const scroll = { threshold: { x: 0.1, y: 0.13 }, acceleration: 7 };

export default function BoardDrag({ skills, onMove, children }) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } })
  );
  const [preview, setPreview] = useState(null);
  const active = skills.find(card => card.id === preview?.id);

  function previewGap({ collisions }) {
    const target = collisions?.[0];
    if (!target) return;
    const status = target.id;
    const { beforeId } = target.data;
    setPreview(prev => !prev || (prev.status === status && prev.beforeId === beforeId)
      ? prev : { ...prev, status, beforeId });
  }

  function finish({ active, collisions }) {
    setPreview(null);
    const target = collisions?.[0];
    if (target) onMove(active.id, target.id, target.data.beforeId);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={findGap} autoScroll={scroll}
      onDragStart={({ active }) => setPreview({ id: active.id })}
      onDragMove={previewGap} onDragOver={previewGap}
      onDragCancel={() => setPreview(null)} onDragEnd={finish}>
      <DragPreview.Provider value={{ skills, active, preview }}>
        {children}
      </DragPreview.Provider>
      <DragOverlay className="pointer-events-none"
        dropAnimation={window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : drop}>
        {active && <CardFace todo={active} floating />}
      </DragOverlay>
    </DndContext>
  );
}
