import type { ChatThreadRef } from '../model/chat.types';

/** Connects push messages with the open chat screens */
const listeners = new Set<() => void>();
let open: ChatThreadRef | null = null;

export const ChatEvents = {
  /** A push said that there is a new message: visible chat screens load it at once */
  newMessage: () => listeners.forEach(l => l()),

  onNewMessage(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** The chat the user is looking at. Returns the function that ends it. */
  opened(thread: ChatThreadRef): () => void {
    open = thread;
    return () => {
      if (open === thread) {
        open = null;
      }
    };
  },

  isOpen: (thread: ChatThreadRef) => open?.kind === thread.kind && open.id === thread.id,
};
