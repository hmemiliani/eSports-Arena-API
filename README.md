# eSports Arena API

REST API to run eSports tournaments from start to finish: create a tournament, let players
join, draw the matches, record the results and get the leaderboard.

Built with NestJS, TypeScript, PostgreSQL and TypeORM.

## What it does

- **Sessions with JWT** and two roles, `Admin` and `Player`.
- **Tournaments** with dates and a maximum number of players. The list is paginated.
- **Registration** closes when the tournament is full, has ended or its matches are drawn.
- **Random draw** of matches. With an odd number of players, the response says who has no rival.
- **Results and leaderboard**, sorted by wins.
- **Interactive docs** with Swagger at `/api/docs`.

## Endpoints

All of them need a session, except the login.

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/auth/login` | Anyone | Get an access token |
| GET | `/api/tournaments?page=1&limit=10` | Any user | List tournaments |
| GET | `/api/tournaments/:id` | Any user | Tournament and its players |
| POST | `/api/tournaments` | Admin | Create a tournament |
| DELETE | `/api/tournaments/:id` | Admin | Delete a tournament |
| POST | `/api/tournaments/:id/join` | Any user | Join a tournament |
| POST | `/api/tournaments/:id/organize-matches` | Admin | Draw the matches |
| GET | `/api/tournaments/:id/leaderboard` | Any user | Leaderboard |
| GET | `/api/matches/tournament/:id` | Any user | Matches of a tournament |
| POST | `/api/matches/:id/register-result` | Admin | Record a result |
| GET, POST, DELETE | `/api/users` | Admin | Manage users |
| GET | `/api/users/:id` | Any user | User details |
| GET, POST, DELETE | `/api/roles` | Admin | Manage roles |

## Run it

You need Node.js 20 or later and a PostgreSQL database.

```bash
npm install
cp .env.example .env   # fill in the database, JWT_SECRET and SEED_PASSWORD
npm run start:dev
```

Open http://localhost:3000/api/docs. With `SEED=true` you can sign in as `admin`, `player1`,
`player2` or `player3`, using the password you set in `SEED_PASSWORD`.

## Tests

The end-to-end tests go through a whole tournament against a real database. They **empty that
database first**, so its name must end in `_test`.

```bash
DATABASE_NAME=arena_test npm run test:e2e
```

## How it is organized

```
src/
  auth/         login, JWT and role checks
  users/        users
  roles/        roles
  tournaments/  tournaments, registration, draw and leaderboard
  matches/      matches and results
  seeders/      optional sample data
```

Passwords are stored hashed with bcrypt and are never included in a response.
