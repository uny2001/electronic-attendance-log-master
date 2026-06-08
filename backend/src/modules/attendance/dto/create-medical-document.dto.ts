import { IsOptional, IsString } from 'class-validator';

export class CreateMedicalDocumentDto {
  @IsString()
  studentUserId!: string;

  @IsString()
  uploadedBy!: string;

  @IsString()
  fileName!: string;

  @IsString()
  filePath!: string;

  @IsString()
  mimeType!: string;

  @IsOptional()
  @IsString()
  studentComment?: string;
}
