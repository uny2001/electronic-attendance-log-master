import { MedicalDocumentStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ListMedicalDocumentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  studentUserId?: string;

  @IsOptional()
  @IsEnum(MedicalDocumentStatus)
  status?: MedicalDocumentStatus;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
