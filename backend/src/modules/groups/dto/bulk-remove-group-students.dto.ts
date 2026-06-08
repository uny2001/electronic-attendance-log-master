import { ArrayMinSize, IsArray, IsString } from 'class-validator';

export class BulkRemoveGroupStudentsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  userIds!: string[];
}
