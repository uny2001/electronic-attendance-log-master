import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { GroupsService } from './groups.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { GraduateGroupDto } from './dto/graduate-group.dto';
import { ArchiveGroupDto } from './dto/archive-group.dto';
import { ListGroupsQueryDto } from './dto/list-groups-query.dto';
import { BulkGroupStudentsDto } from './dto/bulk-group-students.dto';
import { BulkRemoveGroupStudentsDto } from './dto/bulk-remove-group-students.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Get('meta')
  @Roles('admin', 'teacher', 'curator')
  getMeta() {
    return this.groupsService.getMeta();
  }

  @Get()
  @Roles('admin', 'teacher', 'curator')
  listGroups(@Query('includeArchived') includeArchived?: string) {
    return this.groupsService.listGroups(includeArchived === 'true');
  }

  @Get('/search')
  @Roles('admin', 'teacher', 'curator')
  searchGroups(@Query() query: ListGroupsQueryDto) {
    return this.groupsService.searchGroups(query);
  }

  @Get('/archive')
  @Roles('admin')
  listArchivedGroups() {
    return this.groupsService.listArchivedGroups();
  }

  @Get('/archive/expired')
  @Roles('admin')
  listExpiredArchiveGroups() {
    return this.groupsService.listExpiredArchiveGroups();
  }

  @Get('/archive/:id')
  @Roles('admin')
  getArchivedGroup(@Param('id') id: string) {
    return this.groupsService.getArchivedGroup(id);
  }

  @Get('/departments')
  @Roles('admin', 'teacher', 'curator')
  listDepartments() {
    return this.groupsService.listDepartments();
  }

  @Post()
  @Roles('admin')
  createGroup(@Body() dto: CreateGroupDto) {
    return this.groupsService.createGroup(dto);
  }

  @Patch(':id')
  @Roles('admin')
  updateGroup(@Param('id') id: string, @Body() dto: UpdateGroupDto) {
    return this.groupsService.updateGroup(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  deleteGroup(@Param('id') id: string) {
    return this.groupsService.deleteGroup(id);
  }

  @Post(':id/graduate')
  @Roles('admin')
  graduateGroup(@Param('id') id: string, @Body() dto: GraduateGroupDto) {
    return this.groupsService.graduateGroup(id, dto);
  }

  @Post(':id/archive')
  @Roles('admin')
  archiveGroup(@Param('id') id: string, @Body() dto: ArchiveGroupDto) {
    return this.groupsService.archiveGroup(id, dto);
  }

  @Post(':id/students/bulk')
  @Roles('admin')
  addStudentsBulk(@Param('id') id: string, @Body() dto: BulkGroupStudentsDto) {
    return this.groupsService.addStudentsBulk(id, dto);
  }

  @Post(':id/students/remove-bulk')
  @Roles('admin')
  removeStudentsBulk(@Param('id') id: string, @Body() dto: BulkRemoveGroupStudentsDto) {
    return this.groupsService.removeStudentsBulk(id, dto);
  }

  @Post('/departments')
  @Roles('admin')
  createDepartment(@Body() dto: CreateDepartmentDto) {
    return this.groupsService.createDepartment(dto);
  }

  @Patch('/departments/:id')
  @Roles('admin')
  updateDepartment(@Param('id') id: string, @Body() dto: UpdateDepartmentDto) {
    return this.groupsService.updateDepartment(id, dto);
  }

  @Delete('/departments/:id')
  @Roles('admin')
  deleteDepartment(@Param('id') id: string) {
    return this.groupsService.deleteDepartment(id);
  }
}
