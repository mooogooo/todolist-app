import { memo, useContext } from 'react';
import { BoardGroups } from './dragPreview';
import TodoItem from './TodoItem';

function TodoZone({ title, status, onDelete, onEdit, hideHeader }) {
  const cards = useContext(BoardGroups).get(status) ?? [];
  return (
    <div data-zone={status} className="flex flex-col h-full min-h-0 w-full p-4">
      {!hideHeader && (
        <div className="flex items-center justify-between mb-3 px-2">
          <h3 className="font-black text-sm tracking-wide uppercase text-app-text">{title}</h3>
          <span className="font-mono text-sm text-app-text-muted">{cards.length}</span>
        </div>
      )}
      <div className="flex-1 overflow-y-auto [overflow-anchor:none]">
        <div data-list className="relative min-h-full flex flex-col gap-3 py-1">
          {cards.length === 0 ? (
            <div data-empty className="absolute inset-0 flex items-center justify-center text-app-text-muted/50">
              <span className="font-bold text-xs tracking-widest uppercase opacity-25">Empty Slot</span>
            </div>
          ) : cards.map(todo => (
            <TodoItem key={todo.id} todo={todo} onDelete={onDelete} onEdit={onEdit} />
          ))}
          <div data-gap aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default memo(TodoZone);
