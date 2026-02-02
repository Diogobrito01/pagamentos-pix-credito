import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { PaymentOrmEntity } from '../entities/payment.orm-entity';

import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const getTypeOrmConfig = (configService: ConfigService): TypeOrmModuleOptions => {
  return {
    type: 'postgres' as const,
    host: configService.get<string>('DB_HOST', 'localhost'),
    port: configService.get<number>('DB_PORT', 5432),
    username: configService.get<string>('DB_USERNAME', 'postgres'),
    password: configService.get<string>('DB_PASSWORD', 'postgres'),
    database: configService.get<string>('DB_NAME', 'payments_db'),
    entities: [PaymentOrmEntity],
    migrations: ['dist/infrastructure/database/migrations/*.js'],
    synchronize: 
      configService.get<string>('NODE_ENV') !== 'production' || 
      configService.get<string>('DB_SYNCHRONIZE') === 'true',
    logging: configService.get<string>('NODE_ENV') === 'development',
  };
};

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'payments_db',
  entities: [PaymentOrmEntity],
  migrations: ['src/infrastructure/database/migrations/*.ts'],
  synchronize: false,
});

