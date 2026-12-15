import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express/multer';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../common/user-role.enum';
import {
  SiteContentRecord,
  SiteContentService,
  UploadedImage,
} from './site-content.service';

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

  @Post('image')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadImage(@UploadedFile() file: UploadedImage): Promise<SiteContentRecord> {
    return this.siteContentService.uploadImage(file);
  }

  @Delete('image')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  deleteImage(): Promise<SiteContentRecord> {
    return this.siteContentService.deleteImage();
  }
}