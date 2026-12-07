/**
 * The teaching-approach wording is published as Arijit Ganguly's own philosophy only after he approves it
 * (Content → Teaching approach → "confirmed"). Outside production it stays visible for review.
 */
export const showApproach = (confirmedBySir: boolean, isProduction: boolean) => confirmedBySir || !isProduction;
