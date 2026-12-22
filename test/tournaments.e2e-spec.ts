import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

/**
 * Runs against a real PostgreSQL database, which it EMPTIES first.
 * As a safeguard, the database name must end in "_test".
 */
describe('eSports Arena API (e2e)', () => {
  let app: NestExpressApplication;
  let admin: string;
  const players: string[] = [];

  const api = (
    method: 'get' | 'post' | 'delete',
    path: string,
    token?: string,
  ) => {
    const req = request(app.getHttpServer())[method](`/api${path}`);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  const login = async (username: string) => {
    const res = await api('post', '/auth/login').send({
      username,
      password: process.env.SEED_PASSWORD,
    });
    expect(res.status).toBe(201);
    return res.body.access_token as string;
  };

  const newTournament = async (name: string, maxParticipants = 16) => {
    const res = await api('post', '/tournaments', admin).send({
      name,
      description: 'Test',
      startDate: '2090-01-01',
      endDate: '2090-02-01',
      maxParticipants,
    });
    expect(res.status).toBe(201);
    return res.body.id as number;
  };

  beforeAll(async () => {
    if (!process.env.DATABASE_NAME?.endsWith('_test')) {
      throw new Error('DATABASE_NAME must end in "_test".');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    await app.get(DataSource).synchronize(true);
    process.env.SEED = 'true';
    await setupApp(app);
    await app.init();

    admin = await login('admin');
    for (const name of ['player1', 'player2', 'player3']) {
      players.push(await login(name));
    }
  });

  afterAll(() => app?.close());

  it('rejects requests without a session or with a wrong password', async () => {
    await api('get', '/tournaments').expect(401);
    await api('post', '/auth/login')
      .send({ username: 'admin', password: 'wrong' })
      .expect(401);
  });

  it('only lets administrators create, organize and delete', async () => {
    const id = await newTournament('Permissions');
    await api('post', '/tournaments', players[0]).send({}).expect(403);
    await api('post', `/tournaments/${id}/organize-matches`, players[0]).expect(
      403,
    );
    await api('delete', `/tournaments/${id}`, players[0]).expect(403);
    await api('get', '/users', players[0]).expect(403);
    await api('delete', `/tournaments/${id}`, admin).expect(200);
    await api('delete', `/tournaments/${id}`, admin).expect(404);
  });

  it('paginates tournaments', async () => {
    await newTournament('Page A');
    await newTournament('Page B');
    const first = await api('get', '/tournaments?page=1&limit=1', admin);
    const second = await api('get', '/tournaments?page=2&limit=1', admin);
    expect(first.body.data).toHaveLength(1);
    expect(second.body.data).toHaveLength(1);
    expect(second.body.data[0].id).not.toBe(first.body.data[0].id);
    expect(first.body.count).toBeGreaterThanOrEqual(3);
    await api('get', '/tournaments?limit=0', admin).expect(400);
    await api('get', '/tournaments?limit=1000', admin).expect(400);
  });

  it('answers with clear errors instead of failing', async () => {
    const valid = {
      name: 'Champions League',
      description: 'Test',
      startDate: '2090-01-01',
      endDate: '2090-02-01',
      maxParticipants: 4,
    };
    await api('post', '/tournaments', admin).send(valid).expect(409);
    await api('post', '/tournaments', admin)
      .send({ ...valid, name: 'Dates', endDate: '2089-01-01' })
      .expect(400);
    await api('get', '/tournaments/99999', admin).expect(404);
    await api('get', '/tournaments/abc', admin).expect(400);
    await api('get', '/roles/Nobody', admin).expect(404);
    await api('delete', '/users/99999', admin).expect(404);
  });

  it('runs a whole tournament without exposing passwords', async () => {
    const id = await newTournament('Full run', 3);
    const bodies: unknown[] = [];

    await api('post', `/tournaments/${id}/organize-matches`, admin).expect(400);
    for (const token of players) {
      const res = await api('post', `/tournaments/${id}/join`, token);
      expect(res.status).toBe(201);
      bodies.push(res.body);
    }
    await api('post', `/tournaments/${id}/join`, players[0]).expect(400);
    await api('post', `/tournaments/${id}/join`, admin).expect(400); // full

    const organized = await api(
      'post',
      `/tournaments/${id}/organize-matches`,
      admin,
    ).expect(201);
    expect(organized.body.matches).toHaveLength(1);
    expect(organized.body.unpairedPlayer).not.toBeNull();
    await api('post', `/tournaments/${id}/organize-matches`, admin).expect(400);

    const [match] = organized.body.matches;
    const result = `/matches/${match.id}/register-result`;
    await api('post', result, players[0])
      .send({ player1Score: 3, player2Score: 1 })
      .expect(403);
    await api('post', result, admin)
      .send({ player1Score: -1, player2Score: 1 })
      .expect(400);
    const saved = await api('post', result, admin)
      .send({ player1Score: 3, player2Score: 1 })
      .expect(201);
    expect(saved.body.winnerId).toBe(match.player1.id);

    const board = await api('get', `/tournaments/${id}/leaderboard`, admin);
    expect(board.body).toHaveLength(3);
    expect(board.body[0]).toMatchObject({
      user: { id: match.player1.id },
      wins: 1,
    });

    const matches = await api('get', `/matches/tournament/${id}`, players[0]);
    const users = await api('get', '/users', admin);
    bodies.push(organized.body, saved.body, board.body);
    bodies.push(matches.body, users.body);
    expect(JSON.stringify(bodies)).not.toContain('password');
  });

  it('closes registration once the matches are organized', async () => {
    const id = await newTournament('Closed');
    await api('post', `/tournaments/${id}/join`, players[0]).expect(201);
    await api('post', `/tournaments/${id}/join`, players[1]).expect(201);
    await api('post', `/tournaments/${id}/organize-matches`, admin).expect(201);
    await api('post', `/tournaments/${id}/join`, players[2]).expect(400);
  });

  it('creates users without returning the password', async () => {
    const body = { username: 'newcomer', password: 'long-enough' };
    const res = await api('post', '/users', admin).send(body).expect(201);
    expect(res.body.role.name).toBe('Player');
    expect(res.body).not.toHaveProperty('password');
    await api('post', '/users', admin).send(body).expect(409);
    await api('delete', `/users/${res.body.id}`, admin).expect(200);
    await api('post', '/users', admin).send(body).expect(409);
  });
});
