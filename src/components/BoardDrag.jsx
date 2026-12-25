import { useEffect, useMemo, useRef } from 'react';
import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { zoneOf } from '../hooks/skillOrder';
import { BoardGroups, startPreview } from './dragPreview';

// Keep dnd kit's activation, cancellation and release handling. Send positions
// straight to the preview so a high-rate mouse can't queue React renders.
class BoardMouse extends MouseSensor {
  constructor(props) {
    super({ ...props, onMove: props.options.track });
  }
}
class BoardTouch extends TouchSensor {
  constructor(props) {
    super({ ...props, onMove: props.options.track });
  }
}

export default function BoardDrag({ skills, onMove, children }) {
  const board = useRef(null);
  const preview = useRef(null);
  const track = point => preview.current?.move(point);
  const sensors = useSensors(
    useSensor(BoardMouse, { track, activationConstraint: { distance: 5 } }),
    useSensor(BoardTouch, { track, activationConstraint: { delay: 180, tolerance: 7 } })
  );
  const groups = useMemo(() => {
    const zones = new Map();
    for (const skill of skills) {
      const status = zoneOf(skill);
      if (!zones.has(status)) zones.set(status, []);
      zones.get(status).push(skill);
    }
    return zones;
  }, [skills]);

  function cancel() {
    preview.current?.dispose();
    preview.current = null;
  }
  useEffect(() => cancel, []);

  function start({ activatorEvent }) {
    cancel();
    const source = activatorEvent.target.closest('[data-card-id]');
    const point = activatorEvent.touches?.[0] ?? activatorEvent;
    preview.current = startPreview(board.current, source, point);
  }

  function finish({ active }) {
    const target = preview.current?.target();
    cancel();
    if (!target) return;
    const before = groups.get(target.status)?.find(card => String(card.id) === target.before);
    onMove(active.id, target.status, before?.id ?? null);
  }

  return (
    <DndContext sensors={sensors} autoScroll={false}
      onDragStart={start} onDragCancel={cancel} onDragEnd={finish}>
      <BoardGroups.Provider value={groups}>
        <div ref={board} className="contents">{children}</div>
      </BoardGroups.Provider>
    </DndContext>
  );
}
