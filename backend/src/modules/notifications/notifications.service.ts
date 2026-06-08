import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { getPagination, paginated } from '../../common/pagination';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateBulkNotificationDto } from './dto/create-bulk-notification.dto';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { UpsertNotificationSettingDto } from './dto/upsert-notification-setting.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  private getAccessibleUserId(user: AuthenticatedUser, requestedUserId?: string) {
    if (user.roles.includes('admin')) {
      return requestedUserId;
    }

    return user.sub;
  }

  getMeta() {
    return {
      channels: ['system', 'email'],
      configurableByEventType: true,
      entities: ['notifications', 'notification-settings', 'audit-logs'],
    };
  }

  async listNotifications(user: AuthenticatedUser, recipientUserId?: string) {
    const accessibleUserId = this.getAccessibleUserId(user, recipientUserId);

    return this.prisma.notification.findMany({
      where: accessibleUserId
        ? {
            recipientUserId: accessibleUserId,
          }
        : undefined,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        recipient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });
  }

  async listSettings(user: AuthenticatedUser, userId?: string) {
    const accessibleUserId = this.getAccessibleUserId(user, userId);

    return this.prisma.notificationSetting.findMany({
      where: accessibleUserId
        ? {
            userId: accessibleUserId,
          }
        : undefined,
      orderBy: {
        eventType: 'asc',
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });
  }

  async searchNotifications(user: AuthenticatedUser, query: ListNotificationsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const accessibleUserId = this.getAccessibleUserId(user, query.recipientUserId);

    const where: Prisma.NotificationWhereInput = {
      ...(accessibleUserId ? { recipientUserId: accessibleUserId } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          recipient: {
            select: this.userSummarySelect,
          },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async createNotification(dto: CreateNotificationDto) {
    await this.assertUserExists(dto.recipientUserId);

    return this.prisma.notification.create({
      data: {
        recipientUserId: dto.recipientUserId,
        type: dto.type.trim(),
        title: dto.title.trim(),
        message: dto.message.trim(),
        channelSystem: dto.channelSystem ?? true,
        channelEmail: dto.channelEmail ?? false,
      },
      include: {
        recipient: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async createBulkNotification(dto: CreateBulkNotificationDto) {
    const recipientIds = await this.resolveBulkRecipients(dto);

    if (recipientIds.length === 0) {
      throw new BadRequestException('Не выбраны получатели уведомления.');
    }

    const result = await this.prisma.notification.createMany({
      data: recipientIds.map((recipientUserId) => ({
        recipientUserId,
        type: dto.type.trim(),
        title: dto.title.trim(),
        message: dto.message.trim(),
        channelSystem: dto.channelSystem ?? true,
        channelEmail: dto.channelEmail ?? false,
      })),
      skipDuplicates: false,
    });

    return {
      count: result.count,
      recipientUserIds: recipientIds,
    };
  }

  async updateNotification(id: string, dto: UpdateNotificationDto) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('Уведомление не найдено.');
    }

    const isRead = dto.isRead ?? notification.isRead;

    return this.prisma.notification.update({
      where: { id },
      data: {
        type: dto.type?.trim() ?? notification.type,
        title: dto.title?.trim() ?? notification.title,
        message: dto.message?.trim() ?? notification.message,
        channelSystem: dto.channelSystem ?? notification.channelSystem,
        channelEmail: dto.channelEmail ?? notification.channelEmail,
        isRead,
        readAt: isRead ? (notification.readAt ?? new Date()) : null,
      },
      include: {
        recipient: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async deleteNotification(id: string) {
    await this.assertNotificationExists(id);

    return this.prisma.notification.delete({
      where: { id },
      include: {
        recipient: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async upsertSetting(dto: UpsertNotificationSettingDto) {
    await this.assertUserExists(dto.userId);

    return this.prisma.notificationSetting.upsert({
      where: {
        userId_eventType: {
          userId: dto.userId,
          eventType: dto.eventType.trim(),
        },
      },
      update: {
        systemEnabled: dto.systemEnabled,
        emailEnabled: dto.emailEnabled,
      },
      create: {
        userId: dto.userId,
        eventType: dto.eventType.trim(),
        systemEnabled: dto.systemEnabled,
        emailEnabled: dto.emailEnabled,
      },
      include: {
        user: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async deleteSetting(id: string) {
    const setting = await this.prisma.notificationSetting.findUnique({
      where: { id },
    });

    if (!setting) {
      throw new NotFoundException('Настройка уведомлений не найдена.');
    }

    return this.prisma.notificationSetting.delete({
      where: { id },
      include: {
        user: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async listAuditLogs(filters: ListAuditLogsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(filters);
    const where: Prisma.AuditLogWhereInput = {
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.entityType ? { entityType: filters.entityType } : {}),
      ...(filters.entityId ? { entityId: filters.entityId } : {}),
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.from || filters.to
        ? {
            createdAt: {
              ...(filters.from ? { gte: new Date(filters.from) } : {}),
              ...(filters.to ? { lte: new Date(filters.to) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
      where: {
        ...where,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take,
      include: {
        user: {
          select: this.userSummarySelect,
        },
      },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  private readonly userSummarySelect = {
    id: true,
    firstName: true,
    lastName: true,
    middleName: true,
    email: true,
  };

  private async assertUserExists(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден.');
    }
  }

  private async assertNotificationExists(id: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!notification) {
      throw new NotFoundException('Уведомление не найдено.');
    }
  }

  private async resolveBulkRecipients(dto: CreateBulkNotificationDto) {
    const explicitIds = dto.recipientUserIds ?? [];
    const groupIds = dto.groupIds ?? [];
    const roleCodes = dto.roleCodes ?? [];

    if (explicitIds.length === 0 && groupIds.length === 0 && roleCodes.length === 0) {
      return [];
    }

    const users = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          explicitIds.length ? { id: { in: explicitIds } } : undefined,
          groupIds.length
            ? {
                studentProfile: {
                  groupId: {
                    in: groupIds,
                  },
                },
              }
            : undefined,
          roleCodes.length
            ? {
                roles: {
                  some: {
                    role: {
                      code: {
                        in: roleCodes,
                      },
                    },
                  },
                },
              }
            : undefined,
        ].filter(Boolean) as Prisma.UserWhereInput[],
      },
      select: {
        id: true,
      },
    });

    return Array.from(new Set(users.map((user) => user.id)));
  }
}
