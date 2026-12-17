import { useState } from 'react';

export function TaskMenu({ task, onArchive }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <span className="cursor-pointer" onClick={() => setOpen(!open)}>Options</span>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 border">
          <span onClick={() => onArchive(task.id)}>Archive</span>
        </div>
      )}
    </div>
  );
}

export function ConfirmArchive({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40" onClick={onClose}>
      <section role="dialog" aria-modal="true" className="p-6 border">Archive this list?</section>
    </div>
  );
}
