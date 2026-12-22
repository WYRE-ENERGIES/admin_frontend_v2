import dayjs from 'dayjs';

export const EMPTY = '—';

export const DAY_OPTIONS = [7, 14, 30, 90];
export const DEFAULT_DAYS = 30;

/** Reads `?days=` and falls back to the default for anything the picker can't show. */
export const parseDays = (value) => {
  const days = Number(value);
  return DAY_OPTIONS.includes(days) ? days : DEFAULT_DAYS;
};

// Checked for colour-blind separation and contrast on white. A source keeps its
// colour everywhere it appears.
export const SOURCE_COLORS = {
  battery: '#7c3aed',
  grid: '#0d9488',
  generator: '#d97706',
};
export const LOAD_COLOR = '#db2777';

export const SOURCES = [
  { key: 'battery', label: 'Battery' },
  { key: 'grid', label: 'Grid' },
  { key: 'generator', label: 'Generator' },
];

export const sourceLabel = (key) =>
  SOURCES.find((source) => source.key === key)?.label ?? EMPTY;

const isMissing = (value) =>
  value === null || value === undefined || value === '' || Number.isNaN(value);

/** The API sends null when the data isn't there. Show a dash for it, never 0. */
export const formatValue = (value, unit = '', maxDecimals = 1) => {
  if (isMissing(value)) return EMPTY;
  const number = Number(value);
  if (Number.isNaN(number)) return EMPTY;
  const text = number.toLocaleString('en-NG', { maximumFractionDigits: maxDecimals });
  if (!unit) return text;
  return unit === '%' ? `${text}%` : `${text} ${unit}`;
};

export const formatNaira = (value, maxDecimals = 0) => {
  const text = formatValue(value, '', maxDecimals);
  return text === EMPTY ? EMPTY : `₦${text}`;
};

export const formatText = (value) => (isMissing(value) ? EMPTY : String(value));

export const formatNight = (value, format = 'D MMM YYYY') => {
  if (isMissing(value)) return EMPTY;
  const date = dayjs(value);
  return date.isValid() ? date.format(format) : EMPTY;
};

export const formatPeriod = (period) => {
  if (!period?.first_night || !period?.last_night) return EMPTY;
  return `${formatNight(period.first_night, 'D MMM')} – ${formatNight(period.last_night)}`;
};

/** "5 (31%)", or just the count when there is no share. */
export const formatCountPct = (count, pct) => {
  if (isMissing(count)) return EMPTY;
  return isMissing(pct) ? formatValue(count) : `${formatValue(count)} (${formatValue(pct, '%', 0)})`;
};

/** What a row's rank is based on, for example "Full by 01:40" or "80% by 22:55". */
export const describeCharge = (row = {}) => {
  switch (row.ranking_basis) {
    case 'full':
      return row.typical_full_time ? `Full by ${row.typical_full_time}` : 'Reaches full';
    case 'plateau':
      return row.typical_plateau_time
        ? `${formatValue(row.typical_plateau_soc, '%', 0)} by ${row.typical_plateau_time}`
        : 'Levels off below full';
    case 'never_charges':
      return 'Not charged at night';
    case 'no_data':
      return 'Not enough data';
    case 'error':
      return 'Unavailable';
    default:
      return EMPTY;
  }
};

const EVIDENCE_UNITS = {
  kw: 'kW',
  kwh: 'kWh',
  kva: 'kVA',
  kwp: 'kWp',
  pct: '%',
  soc: '%',
  c: '°C',
  hours: 'hours',
  minutes: 'minutes',
};

const EVIDENCE_WORDS = { avg: 'average', soc: 'SOC', pct: '', kwh: '', kw: '', kva: '', kwp: '' };

const evidenceUnit = (words) => {
  // `nights_below_20_pct` is a count of nights, not a percentage.
  if (words[0] === 'nights') return '';
  const lastWord = words[words.length - 1];
  if (EVIDENCE_UNITS[lastWord]) return EVIDENCE_UNITS[lastWord];
  return words.includes('soc') ? '%' : '';
};

/**
 * Evidence keys vary by recommendation code, so label and unit are read from the
 * key itself: `peak_off_grid_load_kw: 47.27` -> "Peak off grid load", "47.27 kW",
 * `nights_below_20_pct: 3` -> "Nights below 20%", "3".
 */
export const describeEvidence = (evidence) => {
  if (!evidence || typeof evidence !== 'object') return [];

  return Object.entries(evidence)
    .map(([key, raw]) => {
      const words = key.replace(/(\d+)_pct\b/g, '$1%').split('_').filter(Boolean);
      const lastWord = words[words.length - 1];
      const unit = evidenceUnit(words);

      const labelWords = words
        .filter((word, index) => !(lastWord === 'c' && index === words.length - 1))
        .map((word) => EVIDENCE_WORDS[word] ?? word)
        .filter(Boolean);
      const label = labelWords.join(' ') || key;

      let value;
      if (typeof raw === 'boolean') value = raw ? 'Yes' : 'No';
      else if (typeof raw === 'number') value = formatValue(raw, unit, 2);
      else if (Array.isArray(raw)) value = raw.map(formatText).join(', ') || EMPTY;
      else if (raw && typeof raw === 'object') value = JSON.stringify(raw);
      else value = formatText(raw);

      return { key, label: label.charAt(0).toUpperCase() + label.slice(1), value };
    });
};
