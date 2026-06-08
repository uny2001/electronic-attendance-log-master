import {
  AttendanceStatus,
  CommentType,
  LessonType,
  MedicalDocumentStatus,
  RelationshipType,
  UserStatus,
} from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class DevService {
  constructor(private readonly prisma: PrismaService) {}

  async seedInitialData() {
    const adminRole = await this.upsertRole('admin', 'Администратор');
    const teacherRole = await this.upsertRole('teacher', 'Преподаватель');
    const curatorRole = await this.upsertRole('curator', 'Куратор');
    const studentRole = await this.upsertRole('student', 'Студент');
    const parentRole = await this.upsertRole('parent', 'Родитель');

    const department = await this.prisma.department.upsert({
      where: { name: 'Информационные системы' },
      update: {},
      create: { name: 'Информационные системы' },
    });

    await this.upsertUser({
      email: 'admin@college.local',
      firstName: 'Марина',
      lastName: 'Администраторова',
      middleName: 'Игоревна',
      phone: '+79000000000',
      roleId: adminRole.id,
    });

    const lectureTeacher = await this.upsertUser({
      email: 'teacher@college.local',
      firstName: 'Алексей',
      lastName: 'Иванов',
      middleName: 'Игоревич',
      phone: '+79000000001',
      roleId: teacherRole.id,
    });

    const practiceTeacher = await this.upsertUser({
      email: 'teacher.practice@college.local',
      firstName: 'Ольга',
      lastName: 'Практикова',
      middleName: 'Сергеевна',
      phone: '+79000000005',
      roleId: teacherRole.id,
    });

    const curator = await this.upsertUser({
      email: 'curator@college.local',
      firstName: 'Дмитрий',
      lastName: 'Сиваков',
      middleName: 'Андреевич',
      phone: '+79000000002',
      roleId: curatorRole.id,
    });

    const group = await this.prisma.group.upsert({
      where: { name: 'ИС-21' },
      update: {
        course: 2,
        departmentId: department.id,
        curatorUserId: curator.id,
      },
      create: {
        name: 'ИС-21',
        course: 2,
        departmentId: department.id,
        curatorUserId: curator.id,
      },
    });

    const mainStudent = await this.upsertStudent({
      email: 'student@college.local',
      firstName: 'Илья',
      lastName: 'Громов',
      middleName: 'Павлович',
      phone: '+79000000013',
      roleId: studentRole.id,
      groupId: group.id,
    });

    const parent = await this.upsertUser({
      email: 'parent@college.local',
      firstName: 'Елена',
      lastName: 'Громова',
      middleName: 'Павловна',
      phone: '+79000000023',
      roleId: parentRole.id,
    });

    await this.prisma.parentLink.upsert({
      where: {
        studentUserId_parentUserId: {
          studentUserId: mainStudent.id,
          parentUserId: parent.id,
        },
      },
      update: {
        relationship: RelationshipType.MOTHER,
      },
      create: {
        studentUserId: mainStudent.id,
        parentUserId: parent.id,
        relationship: RelationshipType.MOTHER,
      },
    });

    const students = await Promise.all([
      this.upsertStudent({
        email: 'abramov@college.local',
        firstName: 'Кирилл',
        lastName: 'Абрамов',
        middleName: 'Сергеевич',
        phone: '+79000000011',
        roleId: studentRole.id,
        groupId: group.id,
      }),
      this.upsertStudent({
        email: 'belousova@college.local',
        firstName: 'Арина',
        lastName: 'Белоусова',
        middleName: 'Максимовна',
        phone: '+79000000012',
        roleId: studentRole.id,
        groupId: group.id,
      }),
      mainStudent,
      this.upsertStudent({
        email: 'egorova@college.local',
        firstName: 'София',
        lastName: 'Егорова',
        middleName: 'Андреевна',
        phone: '+79000000014',
        roleId: studentRole.id,
        groupId: group.id,
      }),
    ]);

    const subject =
      (await this.prisma.subject.findFirst({
        where: {
          name: 'Математика',
          departmentId: department.id,
        },
      })) ??
      (await this.prisma.subject.create({
        data: {
          name: 'Математика',
          departmentId: department.id,
        },
      }));

    await this.prisma.subjectGroup.upsert({
      where: {
        subjectId_groupId: {
          subjectId: subject.id,
          groupId: group.id,
        },
      },
      update: {},
      create: {
        subjectId: subject.id,
        groupId: group.id,
      },
    });

    const lectureAssignment = await this.prisma.teachingAssignment.upsert({
      where: {
        subjectId_groupId_teacherUserId_lessonType: {
          subjectId: subject.id,
          groupId: group.id,
          teacherUserId: lectureTeacher.id,
          lessonType: LessonType.LECTURE,
        },
      },
      update: {
        isActive: true,
      },
      create: {
        subjectId: subject.id,
        groupId: group.id,
        teacherUserId: lectureTeacher.id,
        lessonType: LessonType.LECTURE,
        isActive: true,
      },
    });

    await this.prisma.teachingAssignment.upsert({
      where: {
        subjectId_groupId_teacherUserId_lessonType: {
          subjectId: subject.id,
          groupId: group.id,
          teacherUserId: practiceTeacher.id,
          lessonType: LessonType.PRACTICE,
        },
      },
      update: {
        isActive: true,
      },
      create: {
        subjectId: subject.id,
        groupId: group.id,
        teacherUserId: practiceTeacher.id,
        lessonType: LessonType.PRACTICE,
        isActive: true,
      },
    });

    const sessionDate = new Date('2026-04-20T09:00:00.000Z');

    const classSession =
      (await this.prisma.classSession.findFirst({
        where: {
          teachingAssignmentId: lectureAssignment.id,
          pairNumber: 2,
          sessionDate,
        },
      })) ??
      (await this.prisma.classSession.create({
        data: {
          teachingAssignmentId: lectureAssignment.id,
          subjectId: subject.id,
          groupId: group.id,
          pairNumber: 2,
          sessionDate,
          topic: 'Пределы и производные',
          createdBy: lectureTeacher.id,
        },
      }));

    const recordData = [
      {
        studentUserId: students[0].id,
        status: AttendanceStatus.PRESENT,
        note: 'Без замечаний',
        markedBy: lectureTeacher.id,
      },
      {
        studentUserId: students[1].id,
        status: AttendanceStatus.LATE,
        note: 'Комментарий отправлен родителю',
        markedBy: curator.id,
      },
      {
        studentUserId: students[2].id,
        status: AttendanceStatus.EXCUSED_PENDING,
        note: 'Документ загружен студентом',
        markedBy: students[2].id,
      },
      {
        studentUserId: students[3].id,
        status: AttendanceStatus.ABSENT,
        note: 'Причина не указана',
        markedBy: lectureTeacher.id,
      },
    ];

    for (const record of recordData) {
      await this.prisma.attendanceRecord.upsert({
        where: {
          classSessionId_studentUserId: {
            classSessionId: classSession.id,
            studentUserId: record.studentUserId,
          },
        },
        update: {
          status: record.status,
          note: record.note,
          markedBy: record.markedBy,
          markedAt: new Date(),
        },
        create: {
          classSessionId: classSession.id,
          studentUserId: record.studentUserId,
          status: record.status,
          note: record.note,
          markedBy: record.markedBy,
          markedAt: new Date(),
        },
      });
    }

    const medicalDocument =
      (await this.prisma.medicalDocument.findFirst({
        where: {
          studentUserId: mainStudent.id,
          fileName: 'spravka_15_04.pdf',
        },
      })) ??
      (await this.prisma.medicalDocument.create({
        data: {
          studentUserId: mainStudent.id,
          uploadedBy: mainStudent.id,
          fileName: 'spravka_15_04.pdf',
          filePath: '/files/spravka_15_04.pdf',
          mimeType: 'application/pdf',
          studentComment: 'Отсутствовал по болезни, приложена справка из поликлиники.',
          status: MedicalDocumentStatus.PENDING,
        },
      }));

    const existingPendingReview = await this.prisma.medicalDocumentReview.findFirst({
      where: {
        medicalDocumentId: medicalDocument.id,
        reviewedBy: curator.id,
        status: MedicalDocumentStatus.PENDING,
      },
    });

    if (!existingPendingReview) {
      await this.prisma.medicalDocumentReview.create({
        data: {
          medicalDocumentId: medicalDocument.id,
          reviewedBy: curator.id,
          status: MedicalDocumentStatus.PENDING,
          comment: 'Документ принят куратором в обработку.',
        },
      });
    }

    const existingComment = await this.prisma.teacherComment.findFirst({
      where: {
        studentUserId: students[1].id,
        createdBy: lectureTeacher.id,
        type: CommentType.BEHAVIOR,
      },
    });

    if (!existingComment) {
      await this.prisma.teacherComment.create({
        data: {
          studentUserId: students[1].id,
          createdBy: lectureTeacher.id,
          type: CommentType.BEHAVIOR,
          reason: 'Опоздание на занятие',
          message: 'Студент опоздал на 2 пару. Проведена беседа, информация направлена родителю.',
          subjectId: subject.id,
          classSessionId: classSession.id,
        },
      });
    }

    await this.upsertNotification({
      recipientUserId: students[1].id,
      type: 'teacher_comment',
      title: 'Комментарий преподавателя',
      message: 'Студент опоздал на 2 пару. Проведена беседа.',
      channelSystem: true,
      channelEmail: true,
    });

    await this.upsertNotification({
      recipientUserId: parent.id,
      type: 'teacher_comment_parent',
      title: 'Информация о посещаемости',
      message: 'Преподаватель оставил комментарий по студенту.',
      channelSystem: true,
      channelEmail: true,
    });

    await this.upsertNotification({
      recipientUserId: mainStudent.id,
      type: 'medical_document',
      title: 'Справка загружена',
      message: 'Справка принята в обработку куратором.',
      channelSystem: true,
      channelEmail: false,
    });

    await this.upsertNotificationSetting(mainStudent.id, 'medical_document', true, true);
    await this.upsertNotificationSetting(mainStudent.id, 'teacher_comment', true, true);
    await this.upsertNotificationSetting(parent.id, 'teacher_comment_parent', true, true);
    await this.upsertNotificationSetting(parent.id, 'medical_document', true, false);

    return {
      ok: true,
      accounts: {
        admin: 'admin@college.local',
        teacher: 'teacher@college.local',
        practiceTeacher: 'teacher.practice@college.local',
        curator: 'curator@college.local',
        student: 'student@college.local',
        parent: 'parent@college.local',
        password: 'password123',
      },
      seeded: {
        department: department.name,
        group: group.name,
        subject: subject.name,
        lectureAssignmentId: lectureAssignment.id,
        sessionId: classSession.id,
      },
    };
  }

  private async upsertRole(code: string, name: string) {
    return this.prisma.role.upsert({
      where: { code },
      update: { name },
      create: { code, name },
    });
  }

  private async upsertUser(params: {
    email: string;
    firstName: string;
    lastName: string;
    middleName?: string;
    phone?: string;
    roleId: string;
  }) {
    const passwordHash = await this.hashPassword('password123');

    const user = await this.prisma.user.upsert({
      where: { email: params.email },
      update: {
        firstName: params.firstName,
        lastName: params.lastName,
        middleName: params.middleName ?? null,
        phone: params.phone ?? null,
        status: UserStatus.ACTIVE,
        passwordHash,
      },
      create: {
        email: params.email,
        passwordHash,
        firstName: params.firstName,
        lastName: params.lastName,
        middleName: params.middleName ?? null,
        phone: params.phone ?? null,
        status: UserStatus.ACTIVE,
      },
    });

    await this.prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: user.id,
          roleId: params.roleId,
        },
      },
      update: {},
      create: {
        userId: user.id,
        roleId: params.roleId,
      },
    });

    return user;
  }

  private async upsertStudent(params: {
    email: string;
    firstName: string;
    lastName: string;
    middleName?: string;
    phone?: string;
    roleId: string;
    groupId: string;
  }) {
    const user = await this.upsertUser(params);

    await this.prisma.studentProfile.upsert({
      where: {
        userId: user.id,
      },
      update: {
        groupId: params.groupId,
      },
      create: {
        userId: user.id,
        groupId: params.groupId,
      },
    });

    return user;
  }

  private async upsertNotification(params: {
    recipientUserId: string;
    type: string;
    title: string;
    message: string;
    channelSystem: boolean;
    channelEmail: boolean;
  }) {
    const existing = await this.prisma.notification.findFirst({
      where: {
        recipientUserId: params.recipientUserId,
        type: params.type,
        title: params.title,
      },
    });

    if (existing) {
      return this.prisma.notification.update({
        where: { id: existing.id },
        data: {
          message: params.message,
          channelSystem: params.channelSystem,
          channelEmail: params.channelEmail,
        },
      });
    }

    return this.prisma.notification.create({
      data: params,
    });
  }

  private async upsertNotificationSetting(
    userId: string,
    eventType: string,
    systemEnabled: boolean,
    emailEnabled: boolean,
  ) {
    return this.prisma.notificationSetting.upsert({
      where: {
        userId_eventType: {
          userId,
          eventType,
        },
      },
      update: {
        systemEnabled,
        emailEnabled,
      },
      create: {
        userId,
        eventType,
        systemEnabled,
        emailEnabled,
      },
    });
  }

  private hashPassword(password: string) {
    return hash(password, 10);
  }
}
