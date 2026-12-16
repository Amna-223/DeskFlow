import '@testing-library/jest-dom';

// jsdom has no fetch(). Give every test a safe default so jest.spyOn(global, 'fetch') works.
if (typeof global.fetch === 'undefined') {
  global.fetch = (() => Promise.reject(new Error('fetch is not mocked in this test'))) as typeof fetch;
}
