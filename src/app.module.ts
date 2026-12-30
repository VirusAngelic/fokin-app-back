import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod
} from '@nestjs/common';
import { RegistrosModule } from '@/registros/registros.module';
import { InventarioModule } from '@/inventario/inventario.module';
import { MongooseModule } from '@nestjs/mongoose';
import { AppMiddleware } from '@/app.middleware';
import { SuppliersModule } from '@/registros/suppliers/suppliers.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { configureEnv } from '@/config/';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    RegistrosModule,
    InventarioModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    ConfigModule.forRoot({
      load: [configureEnv],
      envFilePath: `${process.cwd()}/${process.env.NODE_ENV}.env`,
      isGlobal: true
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          absoluteTtl: '1d',
          idleTtl: '30m',
          trustedOrigins: [config.get('FRONTEND_URL')]
        },
        allowInMemoryStorage: process.env.NODE_ENV !== 'release'
      })
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        return {
          uri: configService.get('database.mongoAddress')
        };
      }
    }),
    SuppliersModule,
    AuthModule,
    UsersModule,
    HealthModule
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AppMiddleware)
      .forRoutes({ path: '/*splat', method: RequestMethod.ALL });
  }
}
