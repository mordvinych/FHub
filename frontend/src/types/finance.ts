export interface Deposit {
  id: number;
  bank_name: string;
  deposit_name: string;
  rate_percent: number;
  term_min_months: number;
  term_max_months: number;
  min_amount_rub: number;
  capitalization: boolean;
  replenishment: boolean;
  partial_withdrawal: boolean;
  asv_insured: boolean;
  highlight_tag: string | null;
  conditions_note: string;
  source_url: string;
  is_active: boolean;
  updated_at: string;
}

export interface GlossaryTerm {
  id: number;
  slug: string;
  term: string;
  category: string;
  short_definition: string;
  example: string;
}

export interface InstrumentClass {
  id: string;
  name: string;
  expected_yield: string;
  risk_level: string;
  liquidity: string;
  entry_threshold: string;
  tax_note: string;
  protection: string;
  best_for: string;
}

export interface LearningModulePreview {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  topics: string[];
  estimatedLessons: number;
  level: 'Базовый' | 'Средний' | 'Продвинутый';
}

export interface SecurityPitfall {
  id: string;
  title: string;
  severity: 'Критично' | 'Высокий риск' | 'Частая ошибка';
  summary: string;
  howToAvoid: string;
}
