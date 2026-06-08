import { ArrayMinSize, IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class BulkGroupStudentDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  recordBookNumber?: string;
}

export class BulkGroupStudentsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkGroupStudentDto)
  students!: BulkGroupStudentDto[];
}
