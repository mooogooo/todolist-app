import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, defaultDropAnimationSideEffects, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { DragPreview, findGap } from './dragPreview';
import { zoneOf } from '../hooks/skillOrder';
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
  const groups = useMemo(() => {
    const zones = new Map();
    for (const skill of skills) {
      const status = zoneOf(skill);
      if (!zones.has(status)) zones.set(status, []);
      zones.get(status).push(skill);
    }
    return zones;
  }, [skills]);
  const active = skills.find(card => card.id === preview?.id);
  const remaining = useMemo(() => {
    if (!active) return groups;
    const next = new Map(groups);
    const source = zoneOf(active);
    next.set(source, groups.get(source).filter(card => card !== active));
    return next;
  }, [groups, active]);
  const board = useMemo(() => {
    // Preserve array identities outside the two affected lists.
    if (!active || !preview.status) return { groups, active };
    const next = new Map(remaining);
    const target = [...(next.get(preview.status) ?? [])];
    const index = target.findIndex(card => card.id === preview.beforeId);
    target.splice(index < 0 ? target.length : index, 0, active);
    next.set(preview.status, target);
    return { groups: next, active };
  }, [groups, remaining, active, preview]);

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
      <DragPreview.Provider value={board}>
        <div className={active ? 'board-dragging contents' : 'contents'}>{children}</div>
      </DragPreview.Provider>
      <DragOverlay className="pointer-events-none"
        dropAnimation={window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : drop}>
        {active && <CardFace todo={active} floating />}
      </DragOverlay>
    </DndContext>
  );
}
