import { LessonType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateTeachingAssignmentDto {
  @IsString()
  subjectId!: string;

  @IsString()
  groupId!: string;

  @IsString()
  teacherUserId!: string;

  @IsOptional()
  @IsEnum(LessonType)
  lessonType?: LessonType;
}
