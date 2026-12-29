import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { ErrorFilter } from './common/error.filter.js';
import type { Config } from './config.js';

/** Shared by main.ts and the tests, so both run the same app. */
export function configureApp(app: NestExpressApplication, config: Config) {
  app.set('trust proxy', config.TRUST_PROXY);
  app.enableCors({ origin: config.CORS_ORIGINS });
  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  const spec = new DocumentBuilder()
    .setTitle('Sportex API')
    .setVersion('1')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, spec));
  return app;
}
