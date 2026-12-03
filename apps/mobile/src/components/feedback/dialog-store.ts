import type { DialogRequest } from './dialog-types';

// The dialogs waiting to show, oldest first: one asked for while another is up shows after it.
let queue: readonly DialogRequest[] = [];
const listeners = new Set<() => void>();

function publish(next: readonly DialogRequest[]) {
  queue = next;
  listeners.forEach((listener) => listener());
}

export const pushDialog = (request: DialogRequest) => publish([...queue, request]);

export const closeDialog = () => publish(queue.slice(1));

export const currentDialog = (): DialogRequest | undefined => queue[0];

export function subscribeDialogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
