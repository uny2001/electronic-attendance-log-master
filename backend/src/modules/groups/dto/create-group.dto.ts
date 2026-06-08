import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  course?: number;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  curatorUserId?: string;
}
