import React, { useRef, useState } from 'react';
import { useDrop } from 'react-dnd';
import TodoItem from './TodoItem';

// Find a gap, not a card. This also works in the padding and in a scrolled list.
function gapAt(list, y) {
  if (!list || y == null) return -1;
  for (let i = 0; i < list.children.length; i++) {
    const rect = list.children[i].getBoundingClientRect();
    if (y < rect.top + rect.height / 2) return i;
  }
  return list.children.length;
}

const TodoZone = ({ title, status, todos, onDrop, onDelete, onEdit, hideHeader = false }) => {
  const list = useRef(null);
  const [gap, setGap] = useState(-1);
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'TODO_ITEM',
    drop(item, monitor) {
      const index = gapAt(list.current, monitor.getClientOffset()?.y);
      onDrop(item.id, status, todos[index]?.id ?? null);
    },
    collect: monitor => ({ isOver: monitor.isOver() }),
  }), [todos, status, onDrop]);

  return (
    <div
      ref={drop}
      data-zone={status}
      onDragOver={event => setGap(gapAt(list.current, event.clientY))}
      className={`flex flex-col h-full min-h-0 w-full transition-colors duration-150 p-4 ${isOver ? 'bg-app-primary/10' : ''}`}
    >
      {!hideHeader && (
        <div className="flex items-center justify-between mb-3 px-2">
          <h3 className="font-black text-sm tracking-wide uppercase text-app-text">{title}</h3>
          <span className="font-mono text-sm text-app-text-muted">{todos.length}</span>
        </div>
      )}
      <div ref={list} className="flex-1 overflow-y-auto space-y-3 py-1">
        {todos.length === 0 ? (
          <div className="h-full flex items-center justify-center text-app-text-muted/50">
            <span className="font-bold text-xs tracking-widest uppercase opacity-25">Empty Slot</span>
          </div>
        ) : todos.map((todo, index) => (
          <div key={todo.id} className="relative">
            {isOver && gap === index && (
              <div className="absolute inset-x-1 -top-1 h-0.5 rounded bg-app-primary pointer-events-none" />
            )}
            <TodoItem todo={todo} onDelete={onDelete} onEdit={onEdit} />
            {isOver && gap === todos.length && index === gap - 1 && (
              <div className="absolute inset-x-1 -bottom-1 h-0.5 rounded bg-app-primary pointer-events-none" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default React.memo(TodoZone);
