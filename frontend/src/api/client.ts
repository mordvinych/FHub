import {
  FALLBACK_DEPOSITS,
  FALLBACK_GLOSSARY,
  FALLBACK_INSTRUMENTS,
} from '../data/fallbackData';
import type { Deposit, GlossaryTerm, InstrumentClass } from '../types/finance';

export interface ApiResult<T> {
  data: T;
  fromBackend: boolean;
}

const API_BASE = '/api';

async function fetchJson<T>(path: string, timeoutMs = 2500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function getDeposits(params?: {
  replenishment?: boolean;
  partial_withdrawal?: boolean;
  capitalization?: boolean;
  max_min_amount?: number;
  term_months?: number;
  sort_by?: 'rate_desc' | 'min_amount_asc' | 'term_asc';
}): Promise<ApiResult<Deposit[]>> {
  const search = new URLSearchParams();
  if (params?.replenishment) search.set('replenishment', 'true');
  if (params?.partial_withdrawal) search.set('partial_withdrawal', 'true');
  if (params?.capitalization) search.set('capitalization', 'true');
  if (params?.max_min_amount !== undefined) {
    search.set('max_min_amount', String(params.max_min_amount));
  }
  if (params?.term_months !== undefined) {
    search.set('term_months', String(params.term_months));
  }
  if (params?.sort_by) search.set('sort_by', params.sort_by);

  const query = search.toString();
  try {
    const data = await fetchJson<Deposit[]>(`/deposits${query ? `?${query}` : ''}`);
    return { data, fromBackend: true };
  } catch {
    let filtered = [...FALLBACK_DEPOSITS];
    if (params?.replenishment) filtered = filtered.filter((d) => d.replenishment);
    if (params?.partial_withdrawal) filtered = filtered.filter((d) => d.partial_withdrawal);
    if (params?.capitalization) filtered = filtered.filter((d) => d.capitalization);
    if (params?.max_min_amount !== undefined) {
      filtered = filtered.filter((d) => d.min_amount_rub <= params.max_min_amount!);
    }
    if (params?.term_months !== undefined) {
      filtered = filtered.filter(
        (d) =>
          d.term_min_months <= params.term_months! &&
          d.term_max_months >= params.term_months!,
      );
    }
    if (params?.sort_by === 'min_amount_asc') {
      filtered.sort((a, b) => a.min_amount_rub - b.min_amount_rub || b.rate_percent - a.rate_percent);
    } else if (params?.sort_by === 'term_asc') {
      filtered.sort((a, b) => a.term_min_months - b.term_min_months || b.rate_percent - a.rate_percent);
    } else {
      filtered.sort((a, b) => b.rate_percent - a.rate_percent);
    }
    return { data: filtered, fromBackend: false };
  }
}

export async function getGlossary(params?: {
  q?: string;
  category?: string;
}): Promise<ApiResult<GlossaryTerm[]>> {
  const search = new URLSearchParams();
  if (params?.q) search.set('q', params.q);
  if (params?.category && params.category !== 'Все') {
    search.set('category', params.category);
  }
  const query = search.toString();

  try {
    const data = await fetchJson<GlossaryTerm[]>(`/glossary${query ? `?${query}` : ''}`);
    return { data, fromBackend: true };
  } catch {
    let items = [...FALLBACK_GLOSSARY];
    if (params?.category && params.category !== 'Все') {
      items = items.filter((item) => item.category === params.category);
    }
    if (params?.q) {
      const needle = params.q.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.term.toLowerCase().includes(needle) ||
          item.short_definition.toLowerCase().includes(needle),
      );
    }
    return { data: items, fromBackend: false };
  }
}

export async function getInstruments(): Promise<ApiResult<InstrumentClass[]>> {
  try {
    const data = await fetchJson<InstrumentClass[]>('/instruments');
    return { data, fromBackend: true };
  } catch {
    return { data: FALLBACK_INSTRUMENTS, fromBackend: false };
  }
}
