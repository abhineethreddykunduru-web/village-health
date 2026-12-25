/**
 * Guardrails enforcing the Village Health safety rules:
 * no medicine names, no dosages, and no cure promises.
 */

const DISALLOWED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern:
      /\b(paracetamol|acetaminophen|ibuprofen|aspirin|amoxicillin|azithromycin|ciprofloxacin|metronidazole|dolo|crocin|calpol|combiflam|antibiotic|antibiotics|steroid|steroids|insulin|tablet|tablets|capsule|capsules|syrup|injection|injections|painkiller|painkillers)\b/i,
    reason: "Medicine names are blocked by Village Health safety policy.",
  },
  {
    pattern:
      /\b\d+(\.\d+)?\s*(mg|ml|mcg|iu|tab|tabs|pill|pills|cap|caps|drop|drops|tsp|tbsp|teaspoon|tablespoon)\b/i,
    reason: "Dosage instructions are blocked by Village Health safety policy.",
  },
  {
    pattern:
      /\b(twice a day|three times a day|thrice a day|every \d+ hours|take \d+ (times|doses?))\b/i,
    reason: "Dosing schedules are blocked by Village Health safety policy.",
  },
  {
    pattern:
      /\b(guaranteed cure|guarantee cure|100%\s*cure|cures? (all|completely|permanently|fever|diarrhoea|disease|infection)|miracle cure|permanent cure|definitely cures?|will cure)\b/i,
    reason: "Cure promises are blocked by Village Health safety policy.",
  },
];

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
}

export function checkHealthTextSafety(text: string): SafetyCheckResult {
  for (const rule of DISALLOWED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { safe: false, reason: rule.reason };
    }
  }
  return { safe: true };
}
