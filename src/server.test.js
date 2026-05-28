const request = require('supertest');
const app = require('./server');

describe('API Endpoints', () => {
  describe('GET /', () => {
    it('should return message, env, and version fields', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('env');
      expect(res.body).toHaveProperty('version');
    });

    it('should reflect APP_ENV in the env field', async () => {
      const res = await request(app).get('/');
      const expectedEnv = process.env.APP_ENV || 'undefined';
      expect(res.body.env).toBe(expectedEnv);
    });
  });

  describe('GET /health', () => {
    it('should return status ok and uptime', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: 'ok' });
      expect(res.body).toHaveProperty('uptime');
      expect(typeof res.body.uptime).toBe('number');
    });
  });

  describe('GET /version', () => {
    it('should return version and node version as JSON', async () => {
      const res = await request(app).get('/version');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/json/);
      expect(res.body).toHaveProperty('version', '1.0.0');
      expect(res.body).toHaveProperty('node');
    });
  });
});
