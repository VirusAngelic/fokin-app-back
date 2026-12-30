import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  FastifyAdapter,
  NestFastifyApplication
} from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';

const corsConfig = {
  origin: process.env.FRONTEND_URL,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  optionsSuccessStatus: 204,
  credentials: true
};

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // Images go in the JSON body as base64 (1 MB image = ~1.4 MB of text).
    new FastifyAdapter({ bodyLimit: 2 * 1024 * 1024 }),
    { logger: ['error', 'warn', 'log', 'debug'] }
  );

  // Lets onModuleDestroy run on SIGINT/SIGTERM so open SSE streams close
  app.enableShutdownHooks();

  //Getting env variables
  const configService = app.get(ConfigService);

  // Setting up the port and address
  const PORT = configService.get('APP_PORT');
  const ADDRESS = configService.get('APP_ADDRESS');

  //Configuring the cors and listening to the app
  app.enableCors(corsConfig);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );
  await app.listen(PORT, ADDRESS);
}
bootstrap();
