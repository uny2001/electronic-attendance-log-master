import { RelationshipType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateParentLinkDto {
  @IsString()
  studentUserId!: string;

  @IsString()
  parentUserId!: string;

  @IsOptional()
  @IsEnum(RelationshipType)
  relationship?: RelationshipType;
}
