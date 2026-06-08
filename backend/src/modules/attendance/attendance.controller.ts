import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AttendanceService } from './attendance.service';
import { BulkUpsertAttendanceRecordsDto } from './dto/bulk-upsert-attendance-records.dto';
import { CreateAttendanceRecordDto } from './dto/create-attendance-record.dto';
import { CreateClassSessionDto } from './dto/create-class-session.dto';
import { CreateMedicalDocumentDto } from './dto/create-medical-document.dto';
import { CreateTeacherCommentDto } from './dto/create-teacher-comment.dto';
import { CreateTeachingAssignmentDto } from './dto/create-teaching-assignment.dto';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { LinkSubjectGroupDto } from './dto/link-subject-group.dto';
import { ListAssignmentsQueryDto } from './dto/list-assignments-query.dto';
import { ListMedicalDocumentsQueryDto } from './dto/list-medical-documents-query.dto';
import { ListRecordsQueryDto } from './dto/list-records-query.dto';
import { ListSessionsQueryDto } from './dto/list-sessions-query.dto';
import { ListSubjectsQueryDto } from './dto/list-subjects-query.dto';
import { ReviewMedicalDocumentDto } from './dto/review-medical-document.dto';
import { UpdateAttendanceRecordDto } from './dto/update-attendance-record.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { UpdateTeachingAssignmentDto } from './dto/update-teaching-assignment.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('meta')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  getMeta() {
    return this.attendanceService.getMeta();
  }

  @Get('subjects')
  @Roles('admin', 'teacher', 'curator')
  listSubjects(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.listSubjects(user);
  }

  @Get('subjects/search')
  @Roles('admin', 'teacher', 'curator')
  searchSubjects(@CurrentUser() user: AuthenticatedUser, @Query() query: ListSubjectsQueryDto) {
    return this.attendanceService.searchSubjects(user, query);
  }

  @Post('subjects')
  @Roles('admin')
  createSubject(@Body() dto: CreateSubjectDto) {
    return this.attendanceService.createSubject(dto);
  }

  @Patch('subjects/:id')
  @Roles('admin')
  updateSubject(@Param('id') id: string, @Body() dto: UpdateSubjectDto) {
    return this.attendanceService.updateSubject(id, dto);
  }

  @Delete('subjects/:id')
  @Roles('admin')
  deleteSubject(@Param('id') id: string) {
    return this.attendanceService.deleteSubject(id);
  }

  @Post('subjects/groups')
  @Roles('admin')
  linkSubjectGroup(@Body() dto: LinkSubjectGroupDto) {
    return this.attendanceService.linkSubjectGroup(dto);
  }

  @Get('assignments')
  @Roles('admin', 'teacher', 'curator')
  listTeachingAssignments(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.listTeachingAssignments(user);
  }

  @Get('assignments/search')
  @Roles('admin', 'teacher', 'curator')
  searchTeachingAssignments(@CurrentUser() user: AuthenticatedUser, @Query() query: ListAssignmentsQueryDto) {
    return this.attendanceService.searchTeachingAssignments(user, query);
  }

  @Post('assignments')
  @Roles('admin')
  createTeachingAssignment(@Body() dto: CreateTeachingAssignmentDto) {
    return this.attendanceService.createTeachingAssignment(dto);
  }

  @Patch('assignments/:id')
  @Roles('admin')
  updateTeachingAssignment(@Param('id') id: string, @Body() dto: UpdateTeachingAssignmentDto) {
    return this.attendanceService.updateTeachingAssignment(id, dto);
  }

  @Delete('assignments/:id')
  @Roles('admin')
  deactivateTeachingAssignment(@Param('id') id: string) {
    return this.attendanceService.deactivateTeachingAssignment(id);
  }

  @Get('sessions')
  @Roles('admin', 'teacher', 'curator')
  listClassSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.listClassSessions(user);
  }

  @Get('sessions/search')
  @Roles('admin', 'teacher', 'curator')
  searchClassSessions(@CurrentUser() user: AuthenticatedUser, @Query() query: ListSessionsQueryDto) {
    return this.attendanceService.searchClassSessions(user, query);
  }

  @Post('sessions')
  @Roles('admin', 'teacher')
  createClassSession(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateClassSessionDto) {
    return this.attendanceService.createClassSession(user, dto);
  }

  @Get('records')
  @Roles('admin', 'teacher', 'curator')
  listAttendanceRecords(
    @CurrentUser() user: AuthenticatedUser,
    @Query('classSessionId') classSessionId?: string,
  ) {
    return this.attendanceService.listAttendanceRecords(user, classSessionId);
  }

  @Get('records/search')
  @Roles('admin', 'teacher', 'curator')
  searchAttendanceRecords(@CurrentUser() user: AuthenticatedUser, @Query() query: ListRecordsQueryDto) {
    return this.attendanceService.searchAttendanceRecords(user, query);
  }

  @Get('reports/summary')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  getAttendanceReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query('groupId') groupId?: string,
    @Query('studentUserId') studentUserId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.attendanceService.getAttendanceReport(user, {
      groupId,
      studentUserId,
      from,
      to,
    });
  }

  @Post('records')
  @Roles('admin', 'teacher', 'curator')
  createAttendanceRecord(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAttendanceRecordDto) {
    return this.attendanceService.createAttendanceRecord(user, dto);
  }

  @Patch('records/bulk')
  @Roles('admin', 'teacher', 'curator')
  bulkUpsertAttendanceRecords(@CurrentUser() user: AuthenticatedUser, @Body() dto: BulkUpsertAttendanceRecordsDto) {
    return this.attendanceService.bulkUpsertAttendanceRecords(user, dto);
  }

  @Patch('records/:id')
  @Roles('admin', 'teacher', 'curator')
  updateAttendanceRecord(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAttendanceRecordDto,
  ) {
    return this.attendanceService.updateAttendanceRecord(user, id, dto);
  }

  @Get('medical-documents')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  listMedicalDocuments(@Query('studentUserId') studentUserId?: string) {
    return this.attendanceService.listMedicalDocuments(studentUserId);
  }

  @Get('medical-documents/search')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  searchMedicalDocuments(@Query() query: ListMedicalDocumentsQueryDto) {
    return this.attendanceService.searchMedicalDocuments(query);
  }

  @Get('medical-documents/:id/download')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  async downloadMedicalDocument(@Param('id') id: string, @Res() response: Response) {
    const file = await this.attendanceService.getMedicalDocumentDownload(id);

    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.fileName)}"`);

    return response.sendFile(file.absolutePath);
  }

  @Post('medical-documents/upload')
  @Roles('admin', 'student')
  @UseInterceptors(FileInterceptor('file'))
  uploadMedicalDocumentFile(@UploadedFile() file?: { originalname: string; mimetype: string; buffer: Buffer; size: number }) {
    if (!file) {
      throw new BadRequestException('Файл не передан.');
    }

    return this.attendanceService.saveMedicalDocumentFile(file);
  }

  @Post('medical-documents')
  @Roles('admin', 'student')
  createMedicalDocument(@Body() dto: CreateMedicalDocumentDto) {
    return this.attendanceService.createMedicalDocument(dto);
  }

  @Post('medical-documents/:id/reviews')
  @Roles('admin', 'curator')
  reviewMedicalDocument(@Param('id') id: string, @Body() dto: ReviewMedicalDocumentDto) {
    return this.attendanceService.reviewMedicalDocument(id, dto);
  }

  @Get('teacher-comments')
  @Roles('admin', 'teacher', 'curator', 'student', 'parent')
  listTeacherComments(@CurrentUser() user: AuthenticatedUser, @Query('studentUserId') studentUserId?: string) {
    return this.attendanceService.listTeacherComments(user, studentUserId);
  }

  @Post('teacher-comments')
  @Roles('admin', 'teacher', 'curator')
  createTeacherComment(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTeacherCommentDto) {
    return this.attendanceService.createTeacherComment(user, dto);
  }
}
