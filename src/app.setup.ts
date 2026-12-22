import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Shared by the server and the e2e tests, so both behave the same. */
export function setupApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
