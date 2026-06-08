interface DialogShellProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function DialogShell({
  dialogRef,
  title,
  onClose,
  children,
}: DialogShellProps) {
  return (
    <dialog
      ref={dialogRef}
      className="rounded-xl border border-slate-200 bg-white p-0 shadow-2xl"
      style={{ width: 'min(540px, calc(100vw - 32px))' }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="flex flex-col overflow-hidden"
        style={{ maxHeight: 'calc(100vh - 48px)' }}
      >
        <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded text-base text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
