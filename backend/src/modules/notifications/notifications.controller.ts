import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { CreateBulkNotificationDto } from './dto/create-bulk-notification.dto';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { UpsertNotificationSettingDto } from './dto/upsert-notification-setting.dto';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('meta')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  getMeta() {
    return this.notificationsService.getMeta();
  }

  @Get()
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  listNotifications(
    @CurrentUser() user: AuthenticatedUser,
    @Query('recipientUserId') recipientUserId?: string,
  ) {
    return this.notificationsService.listNotifications(user, recipientUserId);
  }

  @Get('search')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  searchNotifications(@CurrentUser() user: AuthenticatedUser, @Query() query: ListNotificationsQueryDto) {
    return this.notificationsService.searchNotifications(user, query);
  }

  @Post()
  @Roles('admin')
  createNotification(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.createNotification(dto);
  }

  @Post('bulk')
  @Roles('admin')
  createBulkNotification(@Body() dto: CreateBulkNotificationDto) {
    return this.notificationsService.createBulkNotification(dto);
  }

  @Patch(':id')
  @Roles('admin')
  updateNotification(@Param('id') id: string, @Body() dto: UpdateNotificationDto) {
    return this.notificationsService.updateNotification(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  deleteNotification(@Param('id') id: string) {
    return this.notificationsService.deleteNotification(id);
  }

  @Get('settings')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  listSettings(@CurrentUser() user: AuthenticatedUser, @Query('userId') userId?: string) {
    return this.notificationsService.listSettings(user, userId);
  }

  @Post('settings')
  @Roles('admin')
  upsertSetting(@Body() dto: UpsertNotificationSettingDto) {
    return this.notificationsService.upsertSetting(dto);
  }

  @Delete('settings/:id')
  @Roles('admin')
  deleteSetting(@Param('id') id: string) {
    return this.notificationsService.deleteSetting(id);
  }

  @Get('audit-logs')
  @Roles('admin')
  listAuditLogs(@Query() query: ListAuditLogsQueryDto) {
    return this.notificationsService.listAuditLogs(query);
  }
}
