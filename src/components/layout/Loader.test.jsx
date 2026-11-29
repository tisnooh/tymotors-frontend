import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Loader } from './Loader';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

let container;
let root;
beforeEach(() => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

test.each([false, true])('intro lasts four seconds, reduced motion = %s', (reduced) => {
  window.matchMedia = jest.fn(() => ({ matches: reduced }));
  const done = jest.fn();
  act(() => root.render(<Loader onDone={done} />));
  expect(container.querySelector('img').getAttribute('src')).toBe('/tymotors-logo.png');
  act(() => jest.advanceTimersByTime(3399));
  expect(done).not.toHaveBeenCalled();
  expect(container.querySelector('[data-testid="loader-overlay"]').className).toContain('opacity-100');
  act(() => jest.advanceTimersByTime(1));
  expect(container.querySelector('[data-testid="loader-overlay"]').className).toContain('opacity-0');
  act(() => jest.advanceTimersByTime(600));
  expect(done).toHaveBeenCalledTimes(1);
});

test('unmount cancels the introduction timers', () => {
  const done = jest.fn();
  act(() => root.render(<Loader onDone={done} />));
  act(() => root.render(null));
  act(() => jest.runAllTimers());
  expect(done).not.toHaveBeenCalled();
});
