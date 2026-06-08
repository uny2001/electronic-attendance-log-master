import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LessonType, type Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { access, mkdir, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';
import { PrismaService } from '../../common/prisma/prisma.service';
import { getPagination, paginated } from '../../common/pagination';
import type { AuthenticatedUser } from '../auth/auth.types';
import { BulkUpsertAttendanceRecordsDto } from './dto/bulk-upsert-attendance-records.dto';
import { CreateAttendanceRecordDto } from './dto/create-attendance-record.dto';
import { CreateClassSessionDto } from './dto/create-class-session.dto';
import { CreateMedicalDocumentDto } from './dto/create-medical-document.dto';
import { CreateTeacherCommentDto } from './dto/create-teacher-comment.dto';
import { CreateTeachingAssignmentDto } from './dto/create-teaching-assignment.dto';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { LinkSubjectGroupDto } from './dto/link-subject-group.dto';
import { ListAssignmentsQueryDto } from './dto/list-assignments-query.dto';
import { ListMedicalDocumentsQueryDto } from './dto/list-medical-documents-query.dto';
import { ListRecordsQueryDto } from './dto/list-records-query.dto';
import { ListSessionsQueryDto } from './dto/list-sessions-query.dto';
import { ListSubjectsQueryDto } from './dto/list-subjects-query.dto';
import { ReviewMedicalDocumentDto } from './dto/review-medical-document.dto';
import { UpdateAttendanceRecordDto } from './dto/update-attendance-record.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { UpdateTeachingAssignmentDto } from './dto/update-teaching-assignment.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  getMeta() {
    return {
      entities: [
        'teaching-assignments',
        'class-sessions',
        'attendance-records',
        'teacher-comments',
        'medical-documents',
        'medical-document-reviews',
      ],
      lessonTypes: Object.values(LessonType),
      tracksAuditHistory: true,
    };
  }

  async listSubjects(user: AuthenticatedUser) {
    return this.prisma.subject.findMany({
      where: await this.getSubjectAccessWhere(user),
      orderBy: {
        name: 'asc',
      },
      include: {
        department: true,
        subjectGroups: {
          include: {
            group: true,
          },
        },
        teachingAssignments: {
          where: {
            isActive: true,
          },
          include: {
            teacher: {
              select: {
                id: true,
                lastName: true,
                firstName: true,
                middleName: true,
                email: true,
              },
            },
            group: true,
          },
          orderBy: [{ lessonType: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
  }

  async createSubject(dto: CreateSubjectDto) {
    return this.prisma.subject.create({
      data: {
        name: dto.name.trim(),
        departmentId: dto.departmentId ?? null,
      },
      include: {
        department: true,
      },
    });
  }

  async updateSubject(id: string, dto: UpdateSubjectDto) {
    const subject = await this.prisma.subject.findUnique({
      where: { id },
    });

    if (!subject) {
      throw new NotFoundException('Дисциплина не найдена.');
    }

    return this.prisma.subject.update({
      where: { id },
      data: {
        name: dto.name?.trim() ?? subject.name,
        departmentId: dto.departmentId !== undefined ? dto.departmentId || null : subject.departmentId,
      },
      include: {
        department: true,
        subjectGroups: {
          include: {
            group: true,
          },
        },
        teachingAssignments: {
          where: {
            isActive: true,
          },
          include: {
            teacher: {
              select: {
                id: true,
                lastName: true,
                firstName: true,
                middleName: true,
                email: true,
              },
            },
            group: true,
          },
        },
      },
    });
  }

  async deleteSubject(id: string) {
    const subject = await this.prisma.subject.findUnique({
      where: { id },
      include: {
        classSessions: {
          select: { id: true },
        },
        teachingAssignments: {
          select: { id: true },
        },
        comments: {
          select: { id: true },
        },
        subjectGroups: {
          select: { id: true },
        },
      },
    });

    if (!subject) {
      throw new NotFoundException('Дисциплина не найдена.');
    }

    if (
      subject.classSessions.length > 0 ||
      subject.teachingAssignments.length > 0 ||
      subject.comments.length > 0
    ) {
      throw new ConflictException('Нельзя удалить дисциплину, пока у неё есть журналы, назначения или комментарии.');
    }

    await this.prisma.subjectGroup.deleteMany({
      where: { subjectId: id },
    });

    return this.prisma.subject.delete({
      where: { id },
    });
  }

  async linkSubjectGroup(dto: LinkSubjectGroupDto) {
    return this.prisma.subjectGroup.upsert({
      where: {
        subjectId_groupId: {
          subjectId: dto.subjectId,
          groupId: dto.groupId,
        },
      },
      update: {},
      create: {
        subjectId: dto.subjectId,
        groupId: dto.groupId,
      },
      include: {
        subject: true,
        group: true,
      },
    });
  }

  async listTeachingAssignments(user: AuthenticatedUser) {
    return this.prisma.teachingAssignment.findMany({
      where: await this.getAssignmentAccessWhere(user),
      orderBy: [{ createdAt: 'desc' }],
      include: {
        subject: true,
        group: true,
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
    });
  }

  async createTeachingAssignment(dto: CreateTeachingAssignmentDto) {
    await this.prisma.subjectGroup.upsert({
      where: {
        subjectId_groupId: {
          subjectId: dto.subjectId,
          groupId: dto.groupId,
        },
      },
      update: {},
      create: {
        subjectId: dto.subjectId,
        groupId: dto.groupId,
      },
    });

    return this.prisma.teachingAssignment.upsert({
      where: {
        subjectId_groupId_teacherUserId_lessonType: {
          subjectId: dto.subjectId,
          groupId: dto.groupId,
          teacherUserId: dto.teacherUserId,
          lessonType: dto.lessonType ?? LessonType.LECTURE,
        },
      },
      update: {
        isActive: true,
      },
      create: {
        subjectId: dto.subjectId,
        groupId: dto.groupId,
        teacherUserId: dto.teacherUserId,
        lessonType: dto.lessonType ?? LessonType.LECTURE,
        isActive: true,
      },
      include: {
        subject: true,
        group: true,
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
    });
  }

  async updateTeachingAssignment(id: string, dto: UpdateTeachingAssignmentDto) {
    const assignment = await this.prisma.teachingAssignment.findUnique({
      where: { id },
      include: {
        classSessions: {
          select: { id: true },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('Назначение преподавателя не найдено.');
    }

    const nextSubjectId = dto.subjectId ?? assignment.subjectId;
    const nextGroupId = dto.groupId ?? assignment.groupId;
    const nextTeacherUserId = dto.teacherUserId ?? assignment.teacherUserId;
    const nextLessonType = dto.lessonType ?? assignment.lessonType;

    if (
      assignment.classSessions.length > 0 &&
      (nextSubjectId !== assignment.subjectId ||
        nextGroupId !== assignment.groupId ||
        nextTeacherUserId !== assignment.teacherUserId ||
        nextLessonType !== assignment.lessonType)
    ) {
      throw new ConflictException('Нельзя менять основу назначения, пока по нему уже созданы даты занятий.');
    }

    await this.prisma.subjectGroup.upsert({
      where: {
        subjectId_groupId: {
          subjectId: nextSubjectId,
          groupId: nextGroupId,
        },
      },
      update: {},
      create: {
        subjectId: nextSubjectId,
        groupId: nextGroupId,
      },
    });

    return this.prisma.teachingAssignment.update({
      where: { id },
      data: {
        subjectId: nextSubjectId,
        groupId: nextGroupId,
        teacherUserId: nextTeacherUserId,
        lessonType: nextLessonType,
        isActive: dto.isActive ?? assignment.isActive,
      },
      include: {
        subject: true,
        group: true,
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
    });
  }

  async deactivateTeachingAssignment(id: string) {
    const assignment = await this.prisma.teachingAssignment.findUnique({
      where: { id },
    });

    if (!assignment) {
      throw new NotFoundException('Назначение преподавателя не найдено.');
    }

    return this.prisma.teachingAssignment.update({
      where: { id },
      data: {
        isActive: false,
      },
      include: {
        subject: true,
        group: true,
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
    });
  }

  async listClassSessions(user: AuthenticatedUser) {
    return this.prisma.classSession.findMany({
      where: await this.getSessionAccessWhere(user),
      orderBy: [{ sessionDate: 'desc' }, { pairNumber: 'desc' }],
      include: {
        teachingAssignment: {
          include: {
            subject: true,
            group: true,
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
        subject: true,
        group: true,
        creator: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        attendance: true,
      },
    });
  }

  async createClassSession(user: AuthenticatedUser, dto: CreateClassSessionDto) {
    const assignment = await this.resolveAssignmentForSession(user, dto);

    return this.prisma.classSession.create({
      data: {
        teachingAssignmentId: assignment.id,
        subjectId: assignment.subjectId,
        groupId: assignment.groupId,
        sessionDate: new Date(dto.sessionDate),
        pairNumber: dto.pairNumber,
        topic: dto.topic?.trim() || null,
        createdBy: user.sub,
      },
      include: {
        teachingAssignment: {
          include: {
            subject: true,
            group: true,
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
        subject: true,
        group: true,
        creator: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });
  }

  async listAttendanceRecords(user: AuthenticatedUser, classSessionId?: string) {
    const sessionWhere = await this.getSessionAccessWhere(user);

    return this.prisma.attendanceRecord.findMany({
      where: {
        ...(classSessionId ? { classSessionId } : {}),
        classSession: sessionWhere,
      },
      orderBy: {
        markedAt: 'desc',
      },
      include: {
        classSession: {
          include: {
            teachingAssignment: {
              include: {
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
            subject: true,
            group: true,
          },
        },
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        marker: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });
  }

  async createAttendanceRecord(user: AuthenticatedUser, dto: CreateAttendanceRecordDto) {
    await this.assertSessionAccess(user, dto.classSessionId);

    const record = await this.prisma.attendanceRecord.create({
      data: {
        classSessionId: dto.classSessionId,
        studentUserId: dto.studentUserId,
        status: dto.status,
        note: dto.note?.trim() || null,
        markedBy: user.sub,
        markedAt: new Date(),
      },
      include: {
        classSession: true,
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.sub,
        entityType: 'attendance_record',
        entityId: record.id,
        action: 'create',
        newValueJson: {
          status: record.status,
          note: record.note,
        },
      },
    });

    return record;
  }

  async bulkUpsertAttendanceRecords(user: AuthenticatedUser, dto: BulkUpsertAttendanceRecordsDto) {
    const sessionIds = Array.from(new Set(dto.records.map((record) => record.classSessionId)));

    for (const classSessionId of sessionIds) {
      await this.assertSessionAccess(user, classSessionId);
    }

    const records = await this.prisma.$transaction(
      dto.records.map((record) =>
        this.prisma.attendanceRecord.upsert({
          where: {
            classSessionId_studentUserId: {
              classSessionId: record.classSessionId,
              studentUserId: record.studentUserId,
            },
          },
          update: {
            status: record.status,
            note: record.note?.trim() || null,
            updatedBy: user.sub,
            updatedAt: new Date(),
          },
          create: {
            classSessionId: record.classSessionId,
            studentUserId: record.studentUserId,
            status: record.status,
            note: record.note?.trim() || null,
            markedBy: user.sub,
            markedAt: new Date(),
          },
        }),
      ),
    );

    await this.prisma.auditLog.create({
      data: {
        userId: user.sub,
        entityType: 'attendance_record',
        entityId: 'bulk',
        action: 'bulk_upsert',
        newValueJson: {
          count: records.length,
          classSessionIds: sessionIds,
        },
      },
    });

    return {
      count: records.length,
      records,
    };
  }

  async updateAttendanceRecord(user: AuthenticatedUser, id: string, dto: UpdateAttendanceRecordDto) {
    const existingRecord = await this.prisma.attendanceRecord.findUnique({
      where: { id },
      include: {
        classSession: true,
      },
    });

    if (!existingRecord) {
      throw new NotFoundException('Запись посещаемости не найдена.');
    }

    await this.assertSessionAccess(user, existingRecord.classSessionId);

    const updatedRecord = await this.prisma.attendanceRecord.update({
      where: { id },
      data: {
        status: dto.status ?? existingRecord.status,
        note: dto.note?.trim() ?? existingRecord.note,
        updatedBy: user.sub,
        updatedAt: new Date(),
      },
      include: {
        classSession: {
          include: {
            teachingAssignment: {
              include: {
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
        },
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        marker: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.sub,
        entityType: 'attendance_record',
        entityId: id,
        action: 'update',
        oldValueJson: {
          status: existingRecord.status,
          note: existingRecord.note,
        },
        newValueJson: {
          status: updatedRecord.status,
          note: updatedRecord.note,
        },
      },
    });

    return updatedRecord;
  }

  async listMedicalDocuments(studentUserId?: string) {
    return this.prisma.medicalDocument.findMany({
      where: studentUserId ? { studentUserId } : undefined,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        uploader: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        reviews: {
          orderBy: {
            createdAt: 'asc',
          },
          include: {
            reviewer: {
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
  }

  async searchAttendanceRecords(user: AuthenticatedUser, query: ListRecordsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const sessionWhere = await this.getSessionAccessWhere(user);

    const where: Prisma.AttendanceRecordWhereInput = {
      ...(query.classSessionId ? { classSessionId: query.classSessionId } : {}),
      ...(query.studentUserId ? { studentUserId: query.studentUserId } : {}),
      ...(query.status ? { status: query.status } : {}),
      classSession: {
        ...sessionWhere,
        ...(query.groupId ? { groupId: query.groupId } : {}),
        ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.attendanceRecord.findMany({
        where,
        skip,
        take,
        orderBy: {
          markedAt: 'desc',
        },
        include: {
          classSession: {
            include: {
              teachingAssignment: {
                include: {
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
              subject: true,
              group: true,
            },
          },
          student: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
          marker: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
          updater: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.attendanceRecord.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async searchClassSessions(user: AuthenticatedUser, query: ListSessionsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const accessWhere = await this.getSessionAccessWhere(user);

    const where: Prisma.ClassSessionWhereInput = {
      ...accessWhere,
      ...(query.assignmentId ? { teachingAssignmentId: query.assignmentId } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.teacherUserId ? { teachingAssignment: { teacherUserId: query.teacherUserId } } : {}),
      ...(query.pairNumber ? { pairNumber: query.pairNumber } : {}),
      ...(query.from || query.to
        ? {
            sessionDate: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.classSession.findMany({
        where,
        skip,
        take,
        orderBy: [{ sessionDate: 'desc' }, { pairNumber: 'desc' }],
        include: {
          teachingAssignment: {
            include: {
              subject: true,
              group: true,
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
          subject: true,
          group: true,
          creator: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
          attendance: true,
        },
      }),
      this.prisma.classSession.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async searchTeachingAssignments(user: AuthenticatedUser, query: ListAssignmentsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const accessWhere = await this.getAssignmentAccessWhere(user);

    const where: Prisma.TeachingAssignmentWhereInput = {
      ...accessWhere,
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.teacherUserId ? { teacherUserId: query.teacherUserId } : {}),
      ...(query.lessonType ? { lessonType: query.lessonType } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.teachingAssignment.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          subject: true,
          group: true,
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
      }),
      this.prisma.teachingAssignment.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async searchSubjects(user: AuthenticatedUser, query: ListSubjectsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);
    const accessWhere = await this.getSubjectAccessWhere(user);
    const search = query.search?.trim();

    const where: Prisma.SubjectWhereInput = {
      ...(accessWhere ?? {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.groupId ? { subjectGroups: { some: { groupId: query.groupId } } } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.subject.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        include: {
          department: true,
          subjectGroups: {
            include: {
              group: true,
            },
          },
          teachingAssignments: {
            where: {
              isActive: true,
            },
            include: {
              teacher: {
                select: {
                  id: true,
                  lastName: true,
                  firstName: true,
                  middleName: true,
                  email: true,
                },
              },
              group: true,
            },
          },
        },
      }),
      this.prisma.subject.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async searchMedicalDocuments(query: ListMedicalDocumentsQueryDto) {
    const { page, pageSize, skip, take } = getPagination(query);

    const where: Prisma.MedicalDocumentWhereInput = {
      ...(query.studentUserId ? { studentUserId: query.studentUserId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.medicalDocument.findMany({
        where,
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          student: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
          uploader: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              middleName: true,
              email: true,
            },
          },
          reviews: {
            orderBy: {
              createdAt: 'asc',
            },
            include: {
              reviewer: {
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
      }),
      this.prisma.medicalDocument.count({ where }),
    ]);

    return paginated(items, total, page, pageSize);
  }

  async getMedicalDocumentDownload(id: string) {
    const document = await this.prisma.medicalDocument.findUnique({
      where: { id },
      select: {
        fileName: true,
        filePath: true,
        mimeType: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Справка не найдена.');
    }

    const uploadsRoot = resolve(process.cwd(), 'uploads');
    const absolutePath = resolve(process.cwd(), document.filePath);

    if (!absolutePath.startsWith(uploadsRoot)) {
      throw new BadRequestException('Некорректный путь файла.');
    }

    try {
      await access(absolutePath);
    } catch {
      throw new NotFoundException('Файл справки не найден на сервере.');
    }

    return {
      absolutePath,
      fileName: document.fileName,
      mimeType: document.mimeType,
    };
  }

  async saveMedicalDocumentFile(file: { originalname: string; mimetype: string; buffer: Buffer; size: number }) {
    const uploadDir = join(process.cwd(), 'uploads', 'medical-documents');
    const extension = extname(file.originalname);
    const storedFileName = `${randomUUID()}${extension}`;
    const absolutePath = join(uploadDir, storedFileName);
    const relativePath = join('uploads', 'medical-documents', storedFileName).replace(/\\/g, '/');

    await mkdir(uploadDir, { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return {
      fileName: file.originalname,
      filePath: relativePath,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async createMedicalDocument(dto: CreateMedicalDocumentDto) {
    const document = await this.prisma.medicalDocument.create({
      data: {
        studentUserId: dto.studentUserId,
        uploadedBy: dto.uploadedBy,
        fileName: dto.fileName.trim(),
        filePath: dto.filePath.trim(),
        mimeType: dto.mimeType.trim(),
        studentComment: dto.studentComment?.trim() || null,
      },
      include: {
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        uploader: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        reviews: true,
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientUserId: dto.studentUserId,
        type: 'medical_document',
        title: 'Справка загружена',
        message: 'Документ добавлен в систему и ожидает проверки.',
        channelSystem: true,
        channelEmail: false,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: dto.uploadedBy,
        entityType: 'medical_document',
        entityId: document.id,
        action: 'create',
        newValueJson: {
          fileName: document.fileName,
          status: document.status,
        },
      },
    });

    return document;
  }

  async reviewMedicalDocument(id: string, dto: ReviewMedicalDocumentDto) {
    const document = await this.prisma.medicalDocument.findUnique({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException('Справка не найдена.');
    }

    await this.prisma.medicalDocumentReview.create({
      data: {
        medicalDocumentId: id,
        reviewedBy: dto.reviewedBy,
        status: dto.status,
        comment: dto.comment?.trim() || null,
      },
    });

    const updatedDocument = await this.prisma.medicalDocument.update({
      where: { id },
      data: {
        status: dto.status,
      },
      include: {
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        uploader: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        reviews: {
          orderBy: {
            createdAt: 'asc',
          },
          include: {
            reviewer: {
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

    await this.prisma.notification.create({
      data: {
        recipientUserId: document.studentUserId,
        type: 'medical_document_status',
        title: 'Статус справки изменён',
        message:
          dto.status === 'APPROVED'
            ? 'Справка подтверждена куратором.'
            : dto.status === 'REJECTED'
              ? 'Справка отклонена куратором.'
              : 'Справка находится в обработке.',
        channelSystem: true,
        channelEmail: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: dto.reviewedBy,
        entityType: 'medical_document',
        entityId: id,
        action: 'review',
        oldValueJson: {
          status: document.status,
        },
        newValueJson: {
          status: dto.status,
          comment: dto.comment ?? null,
        },
      },
    });

    return updatedDocument;
  }

  async listTeacherComments(user: AuthenticatedUser, studentUserId?: string) {
    let where: Prisma.TeacherCommentWhereInput = studentUserId ? { studentUserId } : {};

    if (user.roles.includes('student')) {
      where = { studentUserId: user.sub };
    } else if (user.roles.includes('parent')) {
      const links = await this.prisma.parentLink.findMany({
        where: {
          parentUserId: user.sub,
        },
        select: {
          studentUserId: true,
        },
      });
      const childIds = links.map((link) => link.studentUserId);

      where = studentUserId && childIds.includes(studentUserId)
        ? { studentUserId }
        : { studentUserId: { in: childIds.length > 0 ? childIds : ['__forbidden__'] } };
    }

    return this.prisma.teacherComment.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        author: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        subject: true,
        classSession: {
          include: {
            group: true,
            teachingAssignment: {
              include: {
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
        },
      },
    });
  }

  async createTeacherComment(user: AuthenticatedUser, dto: CreateTeacherCommentDto) {
    if (dto.classSessionId) {
      await this.assertSessionAccess(user, dto.classSessionId);
    }

    const comment = await this.prisma.teacherComment.create({
      data: {
        studentUserId: dto.studentUserId,
        createdBy: user.sub,
        type: dto.type,
        message: dto.message.trim(),
        reason: dto.reason?.trim() || null,
        subjectId: dto.subjectId ?? null,
        classSessionId: dto.classSessionId ?? null,
      },
      include: {
        student: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        author: {
          select: {
            id: true,
            lastName: true,
            firstName: true,
            middleName: true,
            email: true,
          },
        },
        subject: true,
        classSession: {
          include: {
            group: true,
            teachingAssignment: {
              include: {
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
        },
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientUserId: dto.studentUserId,
        type: 'teacher_comment',
        title: 'Комментарий преподавателя',
        message: dto.message.trim(),
        channelSystem: true,
        channelEmail: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.sub,
        entityType: 'teacher_comment',
        entityId: comment.id,
        action: 'create',
        newValueJson: {
          type: comment.type,
          reason: comment.reason,
          message: comment.message,
        },
      },
    });

    return comment;
  }

  async getAttendanceReport(
    user: AuthenticatedUser,
    filters: {
      groupId?: string;
      studentUserId?: string;
      from?: string;
      to?: string;
    },
  ) {
    const requestedStudentId = filters.studentUserId;
    let studentWhere: Prisma.AttendanceRecordWhereInput = requestedStudentId
      ? { studentUserId: requestedStudentId }
      : {};

    if (user.roles.includes('student')) {
      studentWhere = { studentUserId: user.sub };
    }

    if (user.roles.includes('parent')) {
      const links = await this.prisma.parentLink.findMany({
        where: {
          parentUserId: user.sub,
        },
        select: {
          studentUserId: true,
        },
      });
      const childIds = links.map((link) => link.studentUserId);

      if (requestedStudentId && childIds.includes(requestedStudentId)) {
        studentWhere = { studentUserId: requestedStudentId };
      } else {
        studentWhere = {
          studentUserId: {
            in: childIds.length > 0 ? childIds : ['__forbidden__'],
          },
        };
      }
    }

    const sessionWhere =
      user.roles.includes('student') || user.roles.includes('parent') ? {} : await this.getSessionAccessWhere(user);
    const where = {
      ...studentWhere,
      classSession: {
        ...sessionWhere,
        ...(filters.groupId ? { groupId: filters.groupId } : {}),
        ...(filters.from || filters.to
          ? {
              sessionDate: {
                ...(filters.from ? { gte: new Date(filters.from) } : {}),
                ...(filters.to ? { lte: new Date(filters.to) } : {}),
              },
            }
          : {}),
      },
    };

    const records = await this.prisma.attendanceRecord.findMany({
      where,
      orderBy: [
        {
          classSession: {
            sessionDate: 'asc',
          },
        },
        {
          student: {
            lastName: 'asc',
          },
        },
      ],
      include: {
        classSession: {
          include: {
            group: true,
            subject: true,
            teachingAssignment: true,
          },
        },
        student: {
          include: {
            studentProfile: {
              include: {
                group: true,
              },
            },
          },
        },
      },
    });

    const totals = {
      total: records.length,
      present: 0,
      absent: 0,
      late: 0,
      excusedPending: 0,
      excusedApproved: 0,
      excusedRejected: 0,
    };

    const byStudent = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        groupName: string;
        total: number;
        present: number;
        absent: number;
        late: number;
        excusedApproved: number;
        attendanceRate: number;
      }
    >();

    const detailedRows = records.map((record) => {
      switch (record.status) {
        case 'PRESENT':
          totals.present += 1;
          break;
        case 'ABSENT':
          totals.absent += 1;
          break;
        case 'LATE':
          totals.late += 1;
          break;
        case 'EXCUSED_PENDING':
          totals.excusedPending += 1;
          break;
        case 'EXCUSED_APPROVED':
          totals.excusedApproved += 1;
          break;
        case 'EXCUSED_REJECTED':
          totals.excusedRejected += 1;
          break;
      }

      const studentName = [record.student.lastName, record.student.firstName, record.student.middleName]
        .filter(Boolean)
        .join(' ');
      const groupName = record.student.studentProfile?.group.name ?? record.classSession.group.name;
      const current = byStudent.get(record.studentUserId) ?? {
        studentId: record.studentUserId,
        studentName,
        groupName,
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        excusedApproved: 0,
        attendanceRate: 0,
      };

      current.total += 1;
      if (record.status === 'PRESENT') current.present += 1;
      if (record.status === 'ABSENT') current.absent += 1;
      if (record.status === 'LATE') current.late += 1;
      if (record.status === 'EXCUSED_APPROVED') current.excusedApproved += 1;
      current.attendanceRate = Number(((current.present / current.total) * 100).toFixed(1));
      byStudent.set(record.studentUserId, current);

      return {
        id: record.id,
        sessionDate: record.classSession.sessionDate,
        pairNumber: record.classSession.pairNumber,
        subjectName: record.classSession.subject.name,
        groupName: record.classSession.group.name,
        lessonType: record.classSession.teachingAssignment?.lessonType ?? null,
        studentName,
        status: record.status,
        note: record.note,
      };
    });

    return {
      filters,
      totals,
      byStudent: Array.from(byStudent.values()),
      rows: detailedRows,
    };
  }

  private async getSubjectAccessWhere(user: AuthenticatedUser) {
    if (user.roles.includes('admin')) {
      return undefined;
    }

    if (user.roles.includes('teacher')) {
      return {
        teachingAssignments: {
          some: {
            teacherUserId: user.sub,
            isActive: true,
          },
        },
      };
    }

    if (user.roles.includes('curator')) {
      return {
        OR: [
          {
            subjectGroups: {
              some: {
                group: {
                  curatorUserId: user.sub,
                },
              },
            },
          },
          {
            teachingAssignments: {
              some: {
                isActive: true,
                group: {
                  curatorUserId: user.sub,
                },
              },
            },
          },
        ],
      };
    }

    return {
      id: '__forbidden__',
    };
  }

  private async getAssignmentAccessWhere(user: AuthenticatedUser) {
    if (user.roles.includes('admin')) {
      return {};
    }

    if (user.roles.includes('teacher')) {
      return {
        teacherUserId: user.sub,
        isActive: true,
      };
    }

    if (user.roles.includes('curator')) {
      return {
        isActive: true,
        group: {
          curatorUserId: user.sub,
        },
      };
    }

    return {
      id: '__forbidden__',
    };
  }

  private async getSessionAccessWhere(user: AuthenticatedUser) {
    if (user.roles.includes('admin')) {
      return {};
    }

    if (user.roles.includes('teacher')) {
      return {
        teachingAssignment: {
          teacherUserId: user.sub,
          isActive: true,
        },
      };
    }

    if (user.roles.includes('curator')) {
      return {
        OR: [
          {
            teachingAssignment: {
              isActive: true,
              group: {
                curatorUserId: user.sub,
              },
            },
          },
          {
            AND: [
              { teachingAssignmentId: null },
              {
                group: {
                  curatorUserId: user.sub,
                },
              },
            ],
          },
        ],
      };
    }

    return {
      id: '__forbidden__',
    };
  }

  private async resolveAssignmentForSession(user: AuthenticatedUser, dto: CreateClassSessionDto) {
    if (dto.assignmentId) {
      const assignment = await this.prisma.teachingAssignment.findFirst({
        where: {
          id: dto.assignmentId,
          ...(await this.getAssignmentAccessWhere(user)),
        },
      });

      if (!assignment) {
        throw new ForbiddenException('Нет доступа к выбранному назначению преподавателя.');
      }

      return assignment;
    }

    if (!dto.subjectId || !dto.groupId) {
      throw new BadRequestException('Для создания даты нужно передать assignmentId или пару subjectId + groupId.');
    }

    const assignments = await this.prisma.teachingAssignment.findMany({
      where: {
        subjectId: dto.subjectId,
        groupId: dto.groupId,
        ...(await this.getAssignmentAccessWhere(user)),
      },
    });

    if (assignments.length === 0) {
      throw new NotFoundException('Для выбранной дисциплины и группы не найдено ни одного назначения.');
    }

    if (assignments.length > 1) {
      throw new BadRequestException(
        'Для выбранной дисциплины и группы найдено несколько назначений. Передайте assignmentId.',
      );
    }

    return assignments[0];
  }

  private async assertSessionAccess(user: AuthenticatedUser, classSessionId: string) {
    const session = await this.prisma.classSession.findFirst({
      where: {
        id: classSessionId,
        ...(await this.getSessionAccessWhere(user)),
      },
      select: {
        id: true,
      },
    });

    if (!session) {
      throw new ForbiddenException('Нет доступа к выбранному журналу занятия.');
    }
  }
}
