/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { applyMessageDeletion, mergeTimeline, withoutHiddenMessages } from './messengerState';
import { DELETED_CONTENT } from './chatContent';

test('realtime and history responses never duplicate a message', () => {
  const message = { id: 'one', created_at: '2026-11-05T12:00:00Z', content: 'שלום' };
  expect(mergeTimeline([message], [message])).toEqual([message]);
});

test('history and realtime messages retain chronological order', () => {
  const old = { id: 'old', created_at: '2026-01-01T00:00:00Z' };
  const recent = { id: 'recent', created_at: '2026-11-05T12:00:00Z' };
  expect(mergeTimeline([recent], [old]).map(message => message.id)).toEqual(['old', 'recent']);
});

test('delete for me removes only the local timeline entry', () => {
  const rows = [{ id: 'one', created_at: '2026-12-12T10:00:00Z', content: 'שלום' }];
  expect(applyMessageDeletion(rows, 'one', 'me')).toEqual([]);
});

test('delete for everyone preserves position and shows a tombstone', () => {
  const rows = [{ id: 'one', created_at: '2026-12-12T10:00:00Z', content: '[[img:chat/a/b.jpg]]' }];
  expect(applyMessageDeletion(rows, 'one', 'everyone')).toEqual([{ ...rows[0], content: DELETED_CONTENT }]);
});

test('persistent per-user hidden IDs filter history after refresh', () => {
  const rows = [{ id: 'one', created_at: '2026-12-12T10:00:00Z' }, { id: 'two', created_at: '2026-12-12T10:01:00Z' }];
  expect(withoutHiddenMessages(rows, ['one']).map(row => row.id)).toEqual(['two']);
});

test('simultaneous delete-for-everyone updates are idempotent in the local timeline', () => {
  const rows = [{ id: 'one', created_at: '2026-12-12T10:00:00Z', content: 'פעם אחת' }];
  const once = applyMessageDeletion(rows, 'one', 'everyone');
  expect(applyMessageDeletion(once, 'one', 'everyone')).toEqual(once);
});

test('unchanged sync retains the timeline and existing player entries', () => {
  const rows = [{ id: 'voice', created_at: '2026-12-12T10:00:00Z', content: 'audio' }];
  expect(mergeTimeline(rows, [{ ...rows[0] }])).toBe(rows);
  const changed = mergeTimeline(rows, [{ id: 'new', created_at: '2026-12-12T10:01:00Z', content: 'שלום' }]);
  expect(changed[0]).toBe(rows[0]);
  expect(changed.length).toBe(2);
});
