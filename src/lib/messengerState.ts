import { DELETED_CONTENT } from './chatContent';

export interface TimelineEntry { id: string; created_at: string }

export type DeleteScope = 'me' | 'everyone';

export function applyMessageDeletion<T extends TimelineEntry & { content: string }>(current: T[], id: string, scope: DeleteScope): T[] {
  if (scope === 'me') return current.filter(message => message.id !== id);
  return current.map(message => message.id === id ? { ...message, content: DELETED_CONTENT } : message);
}

export function withoutHiddenMessages<T extends TimelineEntry>(messages: T[], hiddenIds: string[]): T[] {
  const hidden = new Set(hiddenIds);
  return messages.filter(message => !hidden.has(message.id));
}

export function mergeTimeline<T extends TimelineEntry>(current: T[], incoming: T[]): T[] {
  const byId = new Map(current.map(message => [message.id, message]));
  for (const message of incoming) {
    const previous = byId.get(message.id);
    if (!previous || JSON.stringify(previous) !== JSON.stringify(message)) byId.set(message.id, message);
  }
  if (byId.size === current.length && current.every(message => byId.get(message.id) === message)) return current;
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function matchesMessage(content: string, query: string): boolean {
  return content.toLocaleLowerCase('he').includes(query.trim().toLocaleLowerCase('he'));
}