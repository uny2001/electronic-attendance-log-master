import { IsString } from 'class-validator';

export class LinkSubjectGroupDto {
  @IsString()
  subjectId!: string;

  @IsString()
  groupId!: string;
}
