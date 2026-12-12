/**
 * Pure judgements of the nav-labels release assertion.
 *
 * Kept out of the script so a regression can assert them without a built site:
 * the verifier walks `build/` and reads overlays, but "is this pagination card
 * English?" is one decision that must not be re-implemented in a test.
 */

/**
 * English prose: letters, plus a capital or whitespace, and no target script.
 * A single capitalised token (`Certificates`) and a spaced phrase
 * (`WinBox v3 (Legacy)`) are prose; `证书` and `MACsec` are not.
 */
export function isEnglishProse(value) {
  const text = String(value ?? '');
  return /[a-z]/.test(text) && (/[A-Z]/.test(text) || /\s/.test(text)) && !/[\u3400-\u9fff]/.test(text);
}

/**
 * What one pagination card means:
 *
 *   localized           the label carries the target script (nothing to do);
 *   untranslated-target the target page's own title is still English prose, so
 *                       the card is reported as untranslated debt, not as a
 *                       bad label;
 *   english-label       the target is translated but the card still shows an
 *                       English label: the sidebar_label that Docusaurus
 *                       prefers over the title is missing or English.
 */
export function paginationLabelVerdict({
  label,
  targetTitleLocalized,
  policyKept = false,
  keptTerm = false,
} = {}) {
  if (!isEnglishProse(label)) return 'localized';
  if (!targetTitleLocalized) return 'untranslated-target';
  if (policyKept || keptTerm) return 'localized';
  return 'english-label';
}
