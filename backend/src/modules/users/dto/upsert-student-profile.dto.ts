import { StudentStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpsertStudentProfileDto {
  @IsString()
  groupId!: string;

  @IsOptional()
  @IsString()
  recordBookNumber?: string;

  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;
}
