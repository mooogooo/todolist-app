import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { PencilIcon, TrashIcon } from '@heroicons/react/solid';


function TodoItem({ todo, index, placeholder, onDelete, onEdit }) {
  const { listeners, setNodeRef } = useDraggable({ id: todo.id });
  return (
    <div ref={setNodeRef} data-card-id={todo.id} data-index={index}
      data-placeholder={placeholder || undefined} {...listeners}
      className="relative select-none cursor-grab active:cursor-grabbing">
      <CardFace todo={todo} onDelete={onDelete} onEdit={onEdit} />
    </div>
  );
}

export const CardFace = React.memo(function CardFace({ todo, onDelete, onEdit, floating }) {
  return (
    <div
      className={`group flex items-center justify-between p-2 rounded-xl bg-app-surface/50 backdrop-blur-lg border border-app-border/20 shadow-sm transition-colors duration-150 hover:border-app-primary/30 ${floating ? 'floating-card' : ''}`}
    >
      <div className="flex items-center gap-3 pl-1.5 min-w-0 break-words">
        {todo.saving && (
          <span role="status" aria-label="正在同步分类" title="正在同步分类"
            className="absolute left-1 h-1.5 w-1.5 rounded-full bg-app-primary animate-pulse" />
        )}
        <span className="min-w-0 text-sm font-medium text-app-text">
          {todo.title}
        </span>
      </div>

      <div onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
        inert={floating} className="flex shrink-0 items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={() => onEdit(todo.id, prompt('Enter new skill name:', todo.title))}
          className="p-1.5 rounded-lg hover:bg-app-primary/10 text-app-text/40 hover:text-app-primary transition-colors"
        >
          <PencilIcon className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(todo.id)}
          className="p-1.5 rounded-lg hover:bg-red-500/10 text-app-text/40 hover:text-red-500 transition-colors"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

export default React.memo(TodoItem);