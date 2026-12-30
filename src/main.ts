import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const port = config.get<number>('PORT', 8080);
  const prefix = config.get<string>('API_PREFIX', 'api/v1');
  const origins = config
    .get<string>('CORS_ORIGINS', 'http://localhost:2024')
    .split(',')
    .map((s) => s.trim());

  app.setGlobalPrefix(prefix);
  app.use(helmet());
  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swagger = new DocumentBuilder()
    .setTitle('Books Ville API')
    .setDescription('Node/NestJS port of the original Java service')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup(`${prefix}/docs`, app, doc);

  await app.listen(port);
  Logger.log(`Books Ville API ready on http://localhost:${port}/${prefix}`, 'Bootstrap');
}

bootstrap();
