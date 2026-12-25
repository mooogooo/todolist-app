import { createContext } from 'react';

export const DragPreview = createContext(null);

// Use layout positions, unaffected by in-flight animations. Skipping the
// placeholder keeps its entire height stable until we cross another midpoint.
export function findGap({ active, pointerCoordinates, droppableContainers }) {
  if (!pointerCoordinates) return [];
  const { x, y } = pointerCoordinates;
  for (const container of droppableContainers) {
    const list = container.node.current;
    if (!list) continue;
    const zone = list.closest('[data-zone]').getBoundingClientRect();
    if (x < zone.left || x > zone.right || y < zone.top || y > zone.bottom) continue;

    const localY = y - list.getBoundingClientRect().top;
    const cards = container.data.current.cards;
    let beforeId = null;
    for (const node of list.children) {
      const card = cards[node.dataset.index];
      if (card && card.id !== active.id && localY < node.offsetTop + node.offsetHeight / 2) {
        beforeId = card.id;
        break;
      }
    }
    return [{ id: container.id, data: { beforeId } }];
  }
  return [];
}
