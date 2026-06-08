import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateNotificationDto {
  @IsString()
  recipientUserId!: string;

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
