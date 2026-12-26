/**
 * Tells the open mail list what another Gmail screen changed (mail moved to trash, draft sent ...),
 * so the row goes away at once instead of at the next check.
 */
type Listener = (messageId: string) => void;

const listeners = new Set<Listener>();

export const GmailChanges = {
  removed(messageId: string) {
    listeners.forEach(l => l(messageId));
  },
  onRemoved(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
