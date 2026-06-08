import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Prisma, RelationshipType, UserStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { getPagination, paginated } from '../../common/pagination';
import { BulkUpdateUserStatusDto } from './dto/bulk-update-user-status.dto';
import { CreateParentLinkDto } from './dto/create-parent-link.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpsertStudentProfileDto } from './dto/upsert-student-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  getMeta() {
    return {
      entities: ['users', 'roles', 'parent-links', 'student-profiles'],
      importFromExcel: true,
    };
  }

  async listUsers() {
    return this.prisma.user.findMany({
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      include: {
        roles: {
          include: {
            role: true,
          },
        },
        studentProfile: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async listRoles() {
    return this.prisma.role.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  async searchUsers(query: ListUsersQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.groupId
        ? {
            studentProfile: {
              groupId: query.groupId,
            },
          }
        : {}),
      ...(query.studentStatus
        ? {
            studentProfile: {
              ...(query.groupId ? { groupId: query.groupId } : {}),
              status: query.studentStatus,
            },
          }
        : {}),
      ...(query.role
        ? {
            roles: {
              some: {
                role: {
                  code: query.role,
                },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { middleName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        include: {
          roles: {
            include: {
              role: true,
            },
          },
          studentProfile: {
            include: {
              group: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async listParentLinks() {
    return this.prisma.parentLink.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        student: {
          select: this.userSummarySelect,
        },
        parent: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async createUser(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует.');
    }

    const roleCodes = Array.from(
      new Set(
        [dto.roleCode, ...(dto.roleCodes ?? [])]
          .map((code) => code?.trim())
          .filter((code): code is string => Boolean(code)),
      ),
    );
    this.assertRoleCombinationAllowed(roleCodes);

    const roles = roleCodes.length
      ? await this.prisma.role.findMany({
          where: {
            code: {
              in: roleCodes,
            },
          },
        })
      : [];

    const passwordHash = await this.hashPassword(dto.password);

    return this.prisma.user.create({
      data: {
        email,
        passwordHash,
        lastName: dto.lastName.trim(),
        firstName: dto.firstName.trim(),
        middleName: dto.middleName?.trim() || null,
        phone: dto.phone?.trim() || null,
        status: UserStatus.ACTIVE,
        roles: roles.length
          ? {
              create: roles.map((role) => ({
                roleId: role.id,
              })),
            }
          : undefined,
      },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    });
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден.');
    }

    const email = dto.email?.trim().toLowerCase();
    if (email && email !== existingUser.email) {
      const duplicate = await this.prisma.user.findUnique({
        where: { email },
      });

      if (duplicate && duplicate.id !== id) {
        throw new ConflictException('Пользователь с таким email уже существует.');
      }
    }

    const roleCodes = Array.from(
      new Set(
        [dto.roleCode, ...(dto.roleCodes ?? [])]
          .map((code) => code?.trim())
          .filter((code): code is string => Boolean(code)),
      ),
    );
    this.assertRoleCombinationAllowed(roleCodes);

    const roles = roleCodes.length
      ? await this.prisma.role.findMany({
          where: {
            code: {
              in: roleCodes,
            },
          },
        })
      : null;

    const passwordHash = dto.password ? await this.hashPassword(dto.password) : undefined;

    return this.prisma.user.update({
      where: { id },
      data: {
        email: email ?? existingUser.email,
        passwordHash,
        lastName: dto.lastName?.trim() ?? existingUser.lastName,
        firstName: dto.firstName?.trim() ?? existingUser.firstName,
        middleName: dto.middleName !== undefined ? dto.middleName.trim() || null : existingUser.middleName,
        phone: dto.phone !== undefined ? dto.phone.trim() || null : existingUser.phone,
        roles:
          roles !== null
            ? {
                deleteMany: {},
                create: roles.map((role) => ({
                  roleId: role.id,
                })),
              }
            : undefined,
      },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
        studentProfile: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async deactivateUser(id: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден.');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        status: UserStatus.INACTIVE,
      },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
        studentProfile: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async bulkUpdateStatus(dto: BulkUpdateUserStatusDto) {
    return this.prisma.user.updateMany({
      where: {
        id: {
          in: dto.userIds,
        },
      },
      data: {
        status: dto.status,
      },
    });
  }

  async deleteUser(id: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден.');
    }

    try {
      return await this.prisma.user.delete({
        where: { id },
        include: {
          roles: {
            include: {
              role: true,
            },
          },
          studentProfile: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException(
          'Нельзя удалить пользователя физически, пока он связан с журналами, группами, дисциплинами или документами. Используйте деактивацию.',
        );
      }

      throw error;
    }
  }

  async upsertStudentProfile(userId: string, dto: UpsertStudentProfileDto) {
    await this.assertUserExists(userId);
    await this.assertGroupExists(dto.groupId);

    return this.prisma.studentProfile.upsert({
      where: { userId },
      update: {
        groupId: dto.groupId,
        recordBookNumber: dto.recordBookNumber?.trim() || null,
        status: dto.status,
      },
      create: {
        userId,
        groupId: dto.groupId,
        recordBookNumber: dto.recordBookNumber?.trim() || null,
        status: dto.status,
      },
      include: {
        user: {
          select: this.userSummarySelect,
        },
        group: true,
      },
    });
  }

  async deleteStudentProfile(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Профиль студента не найден.');
    }

    return this.prisma.studentProfile.delete({
      where: { userId },
      include: {
        user: {
          select: this.userSummarySelect,
        },
        group: true,
      },
    });
  }

  async createParentLink(dto: CreateParentLinkDto) {
    await this.assertUserExists(dto.studentUserId);
    await this.assertUserExists(dto.parentUserId);

    return this.prisma.parentLink.upsert({
      where: {
        studentUserId_parentUserId: {
          studentUserId: dto.studentUserId,
          parentUserId: dto.parentUserId,
        },
      },
      update: {
        relationship: dto.relationship ?? RelationshipType.OTHER,
      },
      create: {
        studentUserId: dto.studentUserId,
        parentUserId: dto.parentUserId,
        relationship: dto.relationship ?? RelationshipType.OTHER,
      },
      include: {
        student: {
          select: this.userSummarySelect,
        },
        parent: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  async deleteParentLink(id: string) {
    const link = await this.prisma.parentLink.findUnique({
      where: { id },
    });

    if (!link) {
      throw new NotFoundException('Связь родителя и студента не найдена.');
    }

    return this.prisma.parentLink.delete({
      where: { id },
      include: {
        student: {
          select: this.userSummarySelect,
        },
        parent: {
          select: this.userSummarySelect,
        },
      },
    });
  }

  private hashPassword(password: string) {
    return hash(password, 10);
  }

  private assertRoleCombinationAllowed(roleCodes: string[]) {
    if (roleCodes.length <= 1) {
      return;
    }

    const normalizedCodes = Array.from(new Set(roleCodes));
    const allowedTeacherCurator =
      normalizedCodes.length === 2 && normalizedCodes.includes('teacher') && normalizedCodes.includes('curator');

    if (allowedTeacherCurator) {
      return;
    }

    throw new BadRequestException(
      'Недопустимая комбинация ролей. Пользователь может иметь одну основную роль; исключение: teacher + curator. Роль admin назначается отдельно.',
    );
  }

  private readonly userSummarySelect = {
    id: true,
    email: true,
    lastName: true,
    firstName: true,
    middleName: true,
    phone: true,
    status: true,
  } satisfies Prisma.UserSelect;

  private async assertUserExists(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден.');
    }
  }

  private async assertGroupExists(id: string) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!group) {
      throw new NotFoundException('Группа не найдена.');
    }
  }
}
