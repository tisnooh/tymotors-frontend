export function formatPrice(value, currency = 'EUR', locale = 'fr') {
  const options = { style: 'currency', currency, minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2, maximumFractionDigits: 2 };
  try {
    return new Intl.NumberFormat(getLocale(locale), options).format(value);
  } catch (e) {
    return new Intl.NumberFormat('fr-FR', { ...options, currency: 'EUR' }).format(value);
  }
}

export function isStandardPrice(value) {
  return Number.isSafeInteger(value) && value >= 9 && value % 10 === 9;
}

export function getLocale(i18nLng) {
  return i18nLng?.startsWith('fr') ? 'fr-FR' : 'en-EU';
}
