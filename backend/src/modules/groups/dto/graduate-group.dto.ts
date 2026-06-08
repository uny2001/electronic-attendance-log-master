import { IsDateString, IsOptional } from 'class-validator';

export class GraduateGroupDto {
  @IsOptional()
  @IsDateString()
  graduatedAt?: string;
}
