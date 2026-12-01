import { formatPrice, isStandardPrice } from './format';

test.each([29, 49, 79, 149, 199, 299, 499, 999])('whole euro price %s has no artificial decimals', price => {
  expect(formatPrice(price, 'EUR', 'fr')).toBe(`${price}\u00a0€`);
  expect(formatPrice(price, 'EUR', 'fr-FR')).toBe(`${price}\u00a0€`);
});

test.each([[29.99, '29,99'], [14.95, '14,95'], [269.1, '269,10'], [-2.99, '-2,99']])('real cents remain visible for %s', (value, expected) => {
  expect(formatPrice(value, 'EUR', 'fr')).toBe(`${expected}\u00a0€`);
});

test('French grouping and invalid-currency fallback retain cents', () => {
  expect(formatPrice(1299.95, 'EUR', 'fr')).toBe('1\u202f299,95\u00a0€');
  expect(formatPrice(29.99, 'invalid', 'fr')).toBe('29,99\u00a0€');
});

test('English formatting retains decimal precision too', () => {
  expect(formatPrice(29.99, 'EUR', 'en')).toBe('€29.99');
  expect(formatPrice(299, 'EUR', 'en')).toBe('€299');
});

test.each([9, 29, 299, 999])('standard price accepts %s', price => expect(isStandardPrice(price)).toBe(true));
test.each([0, -9, 19.99, 299.01, 298, 300, null, NaN, Infinity, '299'])('standard price rejects %s without rounding', price => expect(isStandardPrice(price)).toBe(false));
