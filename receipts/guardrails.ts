import type { ExperimentStats, GuardrailResult, ReceiptConfig } from "./types";

/**
 * Guardrails answer one question: can this data still be trusted, or is something broken?
 * They are deliberately not about which version is better (that is the experiment's job).
 * A tripped guardrail turns the kill switch on, which sends everyone to control.
 */
export function evaluateGuardrails(stats: ExperimentStats, config: ReceiptConfig): GuardrailResult[] {
  const { srmAlpha, srmMinExposed, brokenVariant } = config.guardrails;
  const results: GuardrailResult[] = [];

  const srmReady = stats.totalExposed >= srmMinExposed;
  const srmTripped = srmReady && stats.srm.pValue < srmAlpha;
  results.push({
    id: "srm",
    label: "Traffic split matches the plan",
    tripped: srmTripped,
    detail: !srmReady
      ? `Waiting for ${srmMinExposed} visitors (now ${stats.totalExposed}).`
      : `χ² = ${stats.srm.chiSquare.toFixed(2)}, p = ${stats.srm.pValue.toFixed(4)} (trips below ${srmAlpha}).` +
        (srmTripped ? " Visitors are not being split as planned, so the comparison is unfair." : ""),
  });

  if (brokenVariant) {
    const control = stats.variants[0];
    const controlOk = control.exposed >= brokenVariant.minExposed && control.rate >= brokenVariant.controlMinRate;
    const broken = stats.variants
      .slice(1)
      .find((v) => controlOk && v.exposed >= brokenVariant.minExposed && v.converted === 0);
    results.push({
      id: "broken_variant",
      label: "Every version can convert",
      tripped: Boolean(broken),
      variant: broken?.key,
      detail: broken
        ? `"${broken.key}" has ${broken.exposed} visitors and no conversions while control converts at ${(control.rate * 100).toFixed(1)}%. That looks like a bug.`
        : `No version with ${brokenVariant.minExposed}+ visitors is stuck at zero conversions.`,
    });
  }

  return results;
}
