import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import { Seeder } from './seeders/index';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);

  // Sample data is opt-in: it creates an administrator account.
  if (process.env.SEED === 'true') {
    await app.get(Seeder).seed();
  }

  const config = new DocumentBuilder()
    .setTitle('eSports Arena API')
    .setDescription('API for managing eSports tournaments')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
