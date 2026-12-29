import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { ErrorFilter } from './common/error.filter.js';

/** Shared by main.ts and the tests, so both run the same app. */
export function configureApp(app: INestApplication): INestApplication {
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
