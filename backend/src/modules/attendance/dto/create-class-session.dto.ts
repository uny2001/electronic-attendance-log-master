import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateClassSessionDto {
  @IsOptional()
  @IsString()
  assignmentId?: string;

  @IsOptional()
  @IsString()
  subjectId?: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsDateString()
  sessionDate!: string;

  @IsInt()
  @Min(1)
  pairNumber!: number;

  @IsOptional()
  @IsString()
  topic?: string;

  @IsOptional()
  @IsString()
  createdBy?: string;
}
