// T-057: the home page shows the seasonal card tile in December through New Year's week (local time).
export function isCardSeason(date = new Date()) {
  const m = date.getMonth();
  return m === 11 || (m === 0 && date.getDate() <= 7);
}

// Switch the featured card copy & default theme to 2027 New Year's cards from Boxing Day through Jan 7.
export function isNewYearCardSeason(date = new Date()) {
  const m = date.getMonth();
  const d = date.getDate();
  return (m === 11 && d >= 26) || (m === 0 && d <= 7);
}
