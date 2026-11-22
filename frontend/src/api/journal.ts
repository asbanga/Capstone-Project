// JOURNAL API
// API functions for:
// GET /journal, POST /journal, PATCH /journal/{id}, DELETE /journal/{id}
//
// See the API contract for the request and response shapes. Every call sends the token:
// the backend only ever returns or changes the signed-in user's own entries.
//
// This file should contain API functions only.
// Do not put UI code here.
import { apiRequest } from '@/api/client';
import type { JournalEntry, JournalListResponse, JournalStatus } from '@/api/types';

export type NewJournalEntry = {
  place_id: string;
  name: string;
  status: JournalStatus;
  notes: string;
};

// Only the fields being changed. The backend leaves the others as they are.
export type JournalChanges = Partial<Pick<JournalEntry, 'status' | 'notes'>>;

export async function listJournal(): Promise<JournalEntry[]> {
  const { entries } = await apiRequest<JournalListResponse>('/journal');
  return entries;
}

// The backend replies 409 if this place is already in the user's journal.
export function createJournalEntry(entry: NewJournalEntry): Promise<JournalEntry> {
  return apiRequest<JournalEntry>('/journal', { method: 'POST', body: entry });
}

export function updateJournalEntry(id: string, changes: JournalChanges): Promise<JournalEntry> {
  return apiRequest<JournalEntry>(`/journal/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
  });
}

// The backend replies 204 No Content.
export function deleteJournalEntry(id: string): Promise<void> {
  return apiRequest<void>(`/journal/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
