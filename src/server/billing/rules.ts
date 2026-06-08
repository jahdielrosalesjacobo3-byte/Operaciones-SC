// TEMPORARY: billing rules subject to change.
// These rules are documented here so future billing work has a single source.
export const TEMPORARY_BILLING_RULES = {
  baseRateMxn: 2500,
  otMultiplier: {
    Norte: 1.25,
    Sur: 1.1,
    Centro: 1,
  },
  needsReviewDiscountPct: 15,
  minimumMonthlyChargeMxn: 1500,
  volumeDiscountPct: 5,
  maxCombinedDiscountPct: 20,
} as const;
