// APR above this is not a display bug -- it's the real base-reward formula
// output on networks with very low staking participation (verified directly
// against LDevnet's own /economics endpoint: base reward rate scales
// roughly inversely with participation, and this network stakes only ~0.5%
// of supply vs. ~9% on real MultiversX devnet). Still, a raw 2000%+ figure
// with no context reads as broken even though it's accurate, so callers use
// this to add a plain-language explanation instead of hiding or capping the
// real number to something fake.
export const EXTREME_APR_THRESHOLD = 100;

export const isExtremeApr = (aprPercent: number | undefined): boolean =>
  aprPercent !== undefined && aprPercent > EXTREME_APR_THRESHOLD;
