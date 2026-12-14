import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../common/user-role.enum';
import { SiteContentRecord, SiteContentService } from './site-content.service';

@Controller('site-content')
export class SiteContentController {
  constructor(private readonly siteContentService: SiteContentService) {}

  @Get()
  getContent(): Promise<SiteContentRecord> {
    return this.siteContentService.getContent();
  }

  @Put()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateContent(@Body() body: Partial<SiteContentRecord>): Promise<SiteContentRecord> {
    return this.siteContentService.updateContent(body);
  }
}