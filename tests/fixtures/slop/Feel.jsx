import { ChevronDown, ChevronRight } from 'lucide-react';

export function Row({ open, onSave }) {
  async function save() {
    await sleep(800);
    onSave();
  }
  return (
    <div className="overscroll-none transition-opacity duration-700">
      <button type="button" onClick={save}>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>
    </div>
  );
}
