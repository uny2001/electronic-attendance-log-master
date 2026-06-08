import { CommentType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateTeacherCommentDto {
  @IsString()
  studentUserId!: string;

  @IsString()
  createdBy!: string;

  @IsEnum(CommentType)
  type!: CommentType;

  @IsString()
  message!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  subjectId?: string;

  @IsOptional()
  @IsString()
  classSessionId?: string;
}
