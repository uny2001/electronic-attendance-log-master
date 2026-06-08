import { Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { DevService } from './dev.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dev')
export class DevController {
  constructor(private readonly devService: DevService) {}

  @Post('seed')
  @Roles('admin', 'teacher', 'curator')
  seed() {
    return this.devService.seedInitialData();
  }
}
