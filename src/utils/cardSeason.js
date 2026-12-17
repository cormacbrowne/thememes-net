// T-057: the home page shows the Christmas card tile in December only (local time).
export function isCardSeason(date = new Date()) {
  return date.getMonth() === 11;
}
