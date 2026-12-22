import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module';
import { SeedersModule } from '../seeders/seeders.module';
import { DemoController } from './demo.controller';
import { DemoGuard } from './demo.guard';
import { DemoService } from './demo.service';

/** Only loaded with DEMO=true. */
@Module({
  imports: [AuthModule, SeedersModule],
  controllers: [DemoController],
  providers: [DemoService, { provide: APP_GUARD, useClass: DemoGuard }],
})
export class DemoModule {}
