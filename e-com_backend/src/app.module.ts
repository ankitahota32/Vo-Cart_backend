import { Module } from '@nestjs/common';
import { MongooseModule, InjectConnection } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Connection, ConnectionStates } from 'mongoose';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 5,
        },
      ],
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI'),
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UserModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {
  constructor(@InjectConnection() private connection: Connection) {
    console.log(
      'MongoDB Connection Status:',
      this.connection.readyState === ConnectionStates.connected
        ? 'Connected'
        : 'Disconnected',
    );
    this.connection.on('connected', () =>
      console.log('MongoDB connected successfully'),
    );
    this.connection.on('error', (err) =>
      console.log('MongoDB connection error:', err),
    );
    this.connection.on('disconnected', () =>
      console.log('MongoDB disconnected'),
    );
  }
}
