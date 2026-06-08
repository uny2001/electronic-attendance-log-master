import { IsDateString, IsOptional } from 'class-validator';

export class ArchiveGroupDto {
  @IsOptional()
  @IsDateString()
  archivedAt?: string;
}
