import type { EntrySource, FoodItem } from './types';

/** In-memory hand-off between the "add" screens and the review editor. */
export interface Draft {
  date: string;
  name: string;
  items: FoodItem[];
  source: EntrySource;
  photo?: string;
  notes?: string;
  confidence?: 'alta' | 'media' | 'baja';
}

let current: Draft | null = null;

export const setDraft = (d: Draft) => {
  current = d;
};
export const getDraft = () => current;
export const clearDraft = () => {
  current = null;
};
