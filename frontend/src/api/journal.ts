/**
 * Journal API
 *
 * Provides API functions for managing a user's restaurant journal entries.
 * All requests are authenticated, and the backend restricts access to
 * entries belonging to the currently signed-in user.
 *
 * Endpoints:
 * - GET /journal — Retrieves the user's journal entries.
 * - POST /journal — Creates a new restaurant journal entry.
 * - PATCH /journal/{id} — Updates selected fields of an existing entry.
 * - DELETE /journal/{id} — Removes an entry from the journal.
 *
 * Each journal entry is associated with a restaurant through its place_id.
 * The backend prevents duplicate entries for the same restaurant and user.
 *
 * Request and response types follow the API contract. This module handles
 * journal API requests, while journal state management and UI interactions
 * are handled elsewhere in the application.
 */

import { apiRequest } from '@/api/client';
import type { JournalEntry, JournalListResponse, JournalStatus } from '@/api/types';

export type NewJournalEntry = {
  place_id: string;
  name: string;
  status: JournalStatus;
  notes: string;
};

// PATCH sends only modified fields, preserving the entry's other values.
export type JournalChanges = Partial<Pick<JournalEntry, 'status' | 'notes'>>;

export async function listJournal(): Promise<JournalEntry[]> {
  const { entries } = await apiRequest<JournalListResponse>('/journal');
  return entries;
}

// Creating an entry for a restaurant already in the user's journal returns HTTP 409.
export function createJournalEntry(entry: NewJournalEntry): Promise<JournalEntry> {
  return apiRequest<JournalEntry>('/journal', { method: 'POST', body: entry });
}

export function updateJournalEntry(id: string, changes: JournalChanges): Promise<JournalEntry> {
  return apiRequest<JournalEntry>(`/journal/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
  });
}

// A successful deletion returns HTTP 204 with no response body.
export function deleteJournalEntry(id: string): Promise<void> {
  return apiRequest<void>(`/journal/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
