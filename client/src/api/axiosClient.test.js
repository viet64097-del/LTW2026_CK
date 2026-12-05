const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv };
  delete process.env.REACT_APP_API_URL;
  delete process.env.REACT_APP_API_PORT;
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

test.each([
  ['http://localhost:3000', {}, 'http://localhost:5000/api'],
  ['http://192.0.2.10:3000', { REACT_APP_API_PORT: '5001' }, 'http://192.0.2.10:5001/api'],
  ['https://app.example.com', {}, '/api'],
  ['https://app.example.com', { REACT_APP_API_URL: 'https://api.example.com/api' }, 'https://api.example.com/api'],
])('uses the expected API address when the page is at %s', (pageURL, env, expected) => {
  Object.assign(process.env, env);
  jest.spyOn(window, 'location', 'get').mockReturnValue(new URL(pageURL));

  jest.isolateModules(() => {
    const axiosClient = require('./axiosClient').default;
    expect(axiosClient.defaults.baseURL).toBe(expected);
  });
});
