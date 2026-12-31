/**
 * Blank-first numeric input helpers.
 * - Never forces "0" or snaps to defaults while the user is typing or clearing a field.
 * - Parsing, clamping, and default fallbacks happen strictly on blur or submit.
 */

export function sanitizeNumericDraft(raw: string, allowDecimal = false): string {
  // Convert Arabic-Indic numerals (٠-٩) to Western digits so mobile Arabic keyboards work smoothly
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫،,]/g, '.');

  if (!allowDecimal) {
    return normalized.replace(/[^\d]/g, '');
  }

  let hasDot = false;
  let result = '';
  for (const ch of normalized) {
    if (ch >= '0' && ch <= '9') {
      result += ch;
    } else if (ch === '.' && !hasDot) {
      hasDot = true;
      result += '.';
    }
  }
  return result;
}

export function parseOptionalNumeric(draft: string): number | undefined {
  const trimmed = draft.trim();
  if (!trimmed || trimmed === '.') return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function clampOnCommit(
  draft: string,
  options: {
    min?: number;
    max?: number;
    fallback?: number;
    integer?: boolean;
  }
): number | undefined {
  const parsed = parseOptionalNumeric(draft);
  if (parsed === undefined) {
    return options.fallback;
  }
  let val = options.integer ? Math.round(parsed) : parsed;
  if (options.min !== undefined) val = Math.max(options.min, val);
  if (options.max !== undefined) val = Math.min(options.max, val);
  return val;
}
