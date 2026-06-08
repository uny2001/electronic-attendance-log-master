import { UserStatus } from '@prisma/client';
import { ArrayMinSize, IsArray, IsEnum, IsString } from 'class-validator';

export class BulkUpdateUserStatusDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  userIds!: string[];

  @IsEnum(UserStatus)
  status!: UserStatus;
}
