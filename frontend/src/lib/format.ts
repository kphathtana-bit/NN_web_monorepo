export const formatKip = (n: number) =>
  new Intl.NumberFormat('lo-LA').format(Math.round(n)) + ' ₭';
