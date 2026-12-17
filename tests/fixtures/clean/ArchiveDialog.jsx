import { Dialog } from '@base-ui/react/dialog';

export function ArchiveDialog({ invoice, onArchive }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="btn">Archive invoice</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/40" />
        <Dialog.Popup className="panel">
          <Dialog.Title>Archive {invoice.number}?</Dialog.Title>
          <Dialog.Close className="btn" onClick={() => onArchive(invoice.id)}>Archive</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
