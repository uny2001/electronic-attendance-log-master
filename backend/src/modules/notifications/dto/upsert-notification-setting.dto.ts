import { IsBoolean, IsString } from 'class-validator';

export class UpsertNotificationSettingDto {
  @IsString()
  userId!: string;

  @IsString()
  eventType!: string;

  @IsBoolean()
  systemEnabled!: boolean;

  @IsBoolean()
  emailEnabled!: boolean;
}
