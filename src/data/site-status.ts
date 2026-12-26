/**
 * One-line owner toggles for the live site.
 * Flip soldOutTonight to true to show the sell-out banner.
 * Set grandOpeningAt to an ISO datetime in AWST, or leave empty to count down to the next pickup window.
 */
export const siteStatus = {
  soldOutTonight: false,
  soldOutMessage: 'SOLD OUT TONIGHT. BACK TUESDAY 5 PM',
  grandOpeningAt: '',
  grandOpeningLabel: 'Grand opening countdown',
} as const;
