import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

/** Run with DEMO=true and a database whose name ends in "_demo". */
const describeDemo = process.env.DEMO === 'true' ? describe : describe.skip;

describeDemo('Demo mode (e2e)', () => {
  let app: NestExpressApplication;
  let admin: string;
  let player: string;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    await setupApp(app);
    await app.init();
  });

  afterAll(() => app?.close());

  it('gives temporary tokens without exposing passwords', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/demo/session')
      .expect(201);
    expect(res.body.players).toHaveLength(6);
    expect(JSON.stringify(res.body)).not.toContain('password');
    admin = res.body.admin.token;
    player = res.body.players[0].token;
  });

  it('keeps users and roles read-only, even for administrators', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/users').set(auth(admin)).expect(200);
    await request(server)
      .post('/api/users')
      .set(auth(admin))
      .send({ username: 'intruder', password: 'long-enough' })
      .expect(403);
    await request(server).delete('/api/users/2').set(auth(admin)).expect(403);
    await request(server).delete('/api/roles/1').set(auth(admin)).expect(403);
  });

  it('still tells players and administrators apart', async () => {
    await request(app.getHttpServer())
      .delete('/api/tournaments/1')
      .set(auth(player))
      .expect(403);
  });

  it('removes tournaments older than an hour', async () => {
    const dataSource = app.get(DataSource);
    await dataSource.query(
      `UPDATE tournament SET "createdAt" = now() - interval '2 hours'`,
    );
    await request(app.getHttpServer()).post('/api/demo/session').expect(201);
    const [{ count }] = await dataSource.query(
      'SELECT count(*)::int AS count FROM tournament',
    );
    expect(count).toBe(0);
  });

  it('serves the demo page', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.headers['content-security-policy']).toBe("default-src 'self'");
  });
});
