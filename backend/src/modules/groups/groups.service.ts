import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GroupStatus, Prisma, StudentStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { getPagination, paginated } from '../../common/pagination';
import { ArchiveGroupDto } from './dto/archive-group.dto';
import { BulkGroupStudentsDto } from './dto/bulk-group-students.dto';
import { BulkRemoveGroupStudentsDto } from './dto/bulk-remove-group-students.dto';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { GraduateGroupDto } from './dto/graduate-group.dto';
import { ListGroupsQueryDto } from './dto/list-groups-query.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { UpdateGroupDto } from './dto/update-group.dto';

@Injectable()
export class GroupsService {
  private readonly archiveRetentionYears = 3;

  constructor(private readonly prisma: PrismaService) {}

  getMeta() {
    return {
      entities: ['groups', 'departments', 'subjects', 'subject-groups'],
      supportsCurators: true,
    };
  }

  async listDepartments() {
    return this.prisma.department.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  async createDepartment(dto: CreateDepartmentDto) {
    return this.prisma.department.create({
      data: {
        name: dto.name.trim(),
      },
    });
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException('Отделение не найдено.');
    }

    return this.prisma.department.update({
      where: { id },
      data: {
        name: dto.name?.trim() ?? department.name,
      },
    });
  }

  async deleteDepartment(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        groups: {
          select: { id: true },
        },
        subjects: {
          select: { id: true },
        },
      },
    });

    if (!department) {
      throw new NotFoundException('Отделение не найдено.');
    }

    if (department.groups.length > 0 || department.subjects.length > 0) {
      throw new ConflictException('Нельзя удалить отделение, пока к нему привязаны группы или дисциплины.');
    }

    return this.prisma.department.delete({
      where: { id },
    });
  }

  async listGroups(includeArchived = false) {
    return this.prisma.group.findMany({
      where: includeArchived
        ? undefined
        : {
            status: GroupStatus.ACTIVE,
          },
      orderBy: {
        name: 'asc',
      },
      include: this.groupInclude,
    });
  }

  async searchGroups(query: ListGroupsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.GroupWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.course ? { course: query.course } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { department: { name: { contains: search, mode: 'insensitive' } } },
              { curator: { lastName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.group.findMany({
        where,
        skip,
        take,
        orderBy: [{ name: 'asc' }],
        include: this.groupInclude,
      }),
      this.prisma.group.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async listArchivedGroups() {
    return this.prisma.group.findMany({
      where: {
        status: {
          in: [GroupStatus.GRADUATED, GroupStatus.ARCHIVED],
        },
      },
      orderBy: [{ archiveRetainUntil: 'asc' }, { name: 'asc' }],
      include: this.groupInclude,
    });
  }

  async listExpiredArchiveGroups() {
    return this.prisma.group.findMany({
      where: {
        status: {
          in: [GroupStatus.GRADUATED, GroupStatus.ARCHIVED],
        },
        archiveRetainUntil: {
          lte: new Date(),
        },
      },
      orderBy: [{ archiveRetainUntil: 'asc' }, { name: 'asc' }],
      include: this.groupInclude,
    });
  }

  async getArchivedGroup(id: string) {
    const group = await this.prisma.group.findFirst({
      where: {
        id,
        status: {
          in: [GroupStatus.GRADUATED, GroupStatus.ARCHIVED],
        },
      },
      include: {
        ...this.groupInclude,
        studentProfiles: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                lastName: true,
                firstName: true,
                middleName: true,
                phone: true,
                status: true,
              },
            },
          },
          orderBy: {
            user: {
              lastName: 'asc',
            },
          },
        },
        subjectGroups: {
          include: {
            subject: true,
          },
        },
        teachingAssignments: {
          include: {
            subject: true,
            teacher: {
              select: {
                id: true,
                lastName: true,
                firstName: true,
                middleName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Архивная группа не найдена.');
    }

    return group;
  }

  async createGroup(dto: CreateGroupDto) {
    return this.prisma.group.create({
      data: {
        name: dto.name.trim(),
        course: dto.course ?? null,
        status: GroupStatus.ACTIVE,
        departmentId: dto.departmentId ?? null,
        curatorUserId: dto.curatorUserId ?? null,
      },
      include: this.groupInclude,
    });
  }

  async updateGroup(id: string, dto: UpdateGroupDto) {
    const group = await this.prisma.group.findUnique({
      where: { id },
    });

    if (!group) {
      throw new NotFoundException('Группа не найдена.');
    }

    return this.prisma.group.update({
      where: { id },
      data: {
        name: dto.name?.trim() ?? group.name,
        course: dto.course ?? group.course,
        departmentId: dto.departmentId !== undefined ? dto.departmentId || null : group.departmentId,
        curatorUserId: dto.curatorUserId !== undefined ? dto.curatorUserId || null : group.curatorUserId,
      },
      include: this.groupInclude,
    });
  }

  async deleteGroup(id: string) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        studentProfiles: {
          select: { id: true },
        },
        subjectGroups: {
          select: { id: true },
        },
        teachingAssignments: {
          select: { id: true },
        },
        classSessions: {
          select: { id: true },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Группа не найдена.');
    }

    if (
      group.studentProfiles.length > 0 ||
      group.subjectGroups.length > 0 ||
      group.teachingAssignments.length > 0 ||
      group.classSessions.length > 0
    ) {
      throw new ConflictException('Нельзя удалить группу, пока у неё есть студенты, журналы или назначения.');
    }

    return this.prisma.group.delete({
      where: { id },
    });
  }

  async graduateGroup(id: string, dto: GraduateGroupDto) {
    await this.assertGroupExists(id);

    const graduatedAt = dto.graduatedAt ? new Date(dto.graduatedAt) : new Date();
    const archiveRetainUntil = this.addRetentionYears(graduatedAt);

    return this.prisma.$transaction(async (tx) => {
      await tx.studentProfile.updateMany({
        where: {
          groupId: id,
          status: StudentStatus.ACTIVE,
        },
        data: {
          status: StudentStatus.GRADUATED,
          graduatedAt,
        },
      });

      return tx.group.update({
        where: { id },
        data: {
          status: GroupStatus.GRADUATED,
          graduatedAt,
          archivedAt: null,
          archiveRetainUntil,
        },
        include: this.groupInclude,
      });
    });
  }

  async archiveGroup(id: string, dto: ArchiveGroupDto) {
    await this.assertGroupExists(id);

    const archivedAt = dto.archivedAt ? new Date(dto.archivedAt) : new Date();
    const archiveRetainUntil = this.addRetentionYears(archivedAt);

    return this.prisma.group.update({
      where: { id },
      data: {
        status: GroupStatus.ARCHIVED,
        archivedAt,
        archiveRetainUntil,
      },
      include: this.groupInclude,
    });
  }

  async addStudentsBulk(id: string, dto: BulkGroupStudentsDto) {
    await this.assertGroupExists(id);

    return this.prisma.$transaction(
      dto.students.map((student) =>
        this.prisma.studentProfile.upsert({
          where: {
            userId: student.userId,
          },
          update: {
            groupId: id,
            recordBookNumber: student.recordBookNumber?.trim() || null,
          },
          create: {
            userId: student.userId,
            groupId: id,
            recordBookNumber: student.recordBookNumber?.trim() || null,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                lastName: true,
                firstName: true,
                middleName: true,
                status: true,
              },
            },
            group: true,
          },
        }),
      ),
    );
  }

  async removeStudentsBulk(id: string, dto: BulkRemoveGroupStudentsDto) {
    await this.assertGroupExists(id);

    return this.prisma.studentProfile.deleteMany({
      where: {
        groupId: id,
        userId: {
          in: dto.userIds,
        },
      },
    });
  }

  private readonly groupInclude = {
    department: true,
    curator: {
      select: {
        id: true,
        lastName: true,
        firstName: true,
        middleName: true,
        email: true,
      },
    },
    studentProfiles: true,
  };

  private addRetentionYears(date: Date) {
    const retainUntil = new Date(date);
    retainUntil.setFullYear(retainUntil.getFullYear() + this.archiveRetentionYears);
    return retainUntil;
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
