import { RotateCcw, X } from 'lucide-react';

export interface SnackbarState {
  id: string;
  message: string;
  canUndo?: boolean;
}

interface UndoSnackbarProps {
  snackbar: SnackbarState | null;
  onUndo?: () => void;
  onDismiss: () => void;
}

export function UndoSnackbar({ snackbar, onUndo, onDismiss }: UndoSnackbarProps) {
  if (!snackbar) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md"
    >
      <div className="bg-[#111322] text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 border border-white/10">
        <p className="text-sm font-medium leading-snug">{snackbar.message}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          {snackbar.canUndo && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[#FF1E8E] hover:bg-[#E6007A] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
