import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { DemoService } from './demo/demo.service';
import { Seeder } from './seeders/index';

/** Shared by the server and the e2e tests, so both behave the same. */
export async function setupApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.disable('x-powered-by');

  if (process.env.DEMO === 'true') {
    // The host puts one proxy in front; without this, rate limits would be shared.
    app.set('trust proxy', 1);
    app.useStaticAssets(join(process.cwd(), 'public'), {
      setHeaders: (res) => {
        res.setHeader('Content-Security-Policy', "default-src 'self'");
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    });
    await app.get(DemoService, { strict: false }).reset();
  } else if (process.env.SEED === 'true') {
    // Sample data is opt-in: it creates an administrator account.
    if (!process.env.SEED_PASSWORD) {
      throw new Error('SEED=true needs a SEED_PASSWORD.');
    }
    await app.get(Seeder).seed({
      players: ['player1', 'player2', 'player3'],
      password: process.env.SEED_PASSWORD,
    });
  }
}
