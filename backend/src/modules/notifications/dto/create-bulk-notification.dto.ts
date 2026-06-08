import { ArrayMinSize, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateBulkNotificationDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  recipientUserIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  groupIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roleCodes?: string[];

  @IsString()
  type!: string;

  @IsString()
  title!: string;

  @IsString()
  message!: string;

  @IsOptional()
  @IsBoolean()
  channelSystem?: boolean;

  @IsOptional()
  @IsBoolean()
  channelEmail?: boolean;
}
