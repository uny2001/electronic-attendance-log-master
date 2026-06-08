import { MedicalDocumentStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class ReviewMedicalDocumentDto {
  @IsString()
  reviewedBy!: string;

  @IsEnum(MedicalDocumentStatus)
  status!: MedicalDocumentStatus;

  @IsOptional()
  @IsString()
  comment?: string;
}
