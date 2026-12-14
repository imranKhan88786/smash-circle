import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { SiteContentController } from './site-content.controller';
import { SiteContentService } from './site-content.service';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [SiteContentController],
  providers: [SiteContentService],
})
export class SiteContentModule {}