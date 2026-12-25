export const zoneOf = row => row.status || 'inbox';

// Keep new cards first in the server's creation order. Only IDs are stored locally.
export function orderedRows(rows, order, pending) {
  const zones = new Map();
  for (const row of rows) {
    const move = pending.get(row.id);
    const status = move?.target ?? zoneOf(row);
    if (!zones.has(status)) zones.set(status, []);
    zones.get(status).push(move ? { ...row, status, saving: true } : row);
  }
  return [...zones].flatMap(([status, cards]) => {
    const ids = order[status];
    if (!Array.isArray(ids)) return cards;
    const rank = new Map(ids.map((id, i) => [id, i]));
    return cards.sort((a, b) => (rank.get(a.id) ?? -1) - (rank.get(b.id) ?? -1));
  });
}

export function insertBefore(cards, id, beforeId) {
  if (beforeId === id) return null;
  const ids = cards.map(card => card.id);
  const next = ids.filter(key => key !== id);
  const index = next.indexOf(beforeId);
  next.splice(index < 0 ? next.length : index, 0, id);
  return ids.length === next.length && ids.every((key, i) => key === next[i]) ? null : next;
}
