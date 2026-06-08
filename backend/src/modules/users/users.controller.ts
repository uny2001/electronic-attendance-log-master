import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateParentLinkDto } from './dto/create-parent-link.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { BulkUpdateUserStatusDto } from './dto/bulk-update-user-status.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpsertStudentProfileDto } from './dto/upsert-student-profile.dto';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('meta')
  @Roles('admin', 'teacher', 'curator')
  getMeta() {
    return this.usersService.getMeta();
  }

  @Get()
  @Roles('admin', 'teacher', 'curator')
  listUsers() {
    return this.usersService.listUsers();
  }

  @Get('/search')
  @Roles('admin', 'teacher', 'curator')
  searchUsers(@Query() query: ListUsersQueryDto) {
    return this.usersService.searchUsers(query);
  }

  @Get('/roles')
  @Roles('admin')
  listRoles() {
    return this.usersService.listRoles();
  }

  @Get('/parent-links')
  @Roles('admin')
  listParentLinks() {
    return this.usersService.listParentLinks();
  }

  @Post()
  @Roles('admin')
  createUser(@Body() dto: CreateUserDto) {
    return this.usersService.createUser(dto);
  }

  @Patch(':id')
  @Roles('admin')
  updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.updateUser(id, dto);
  }

  @Patch('/bulk/status')
  @Roles('admin')
  bulkUpdateStatus(@Body() dto: BulkUpdateUserStatusDto) {
    return this.usersService.bulkUpdateStatus(dto);
  }

  @Delete(':id')
  @Roles('admin')
  deactivateUser(@Param('id') id: string) {
    return this.usersService.deactivateUser(id);
  }

  @Delete(':id/hard')
  @Roles('admin')
  deleteUser(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }

  @Post(':id/student-profile')
  @Roles('admin')
  upsertStudentProfile(@Param('id') userId: string, @Body() dto: UpsertStudentProfileDto) {
    return this.usersService.upsertStudentProfile(userId, dto);
  }

  @Delete(':id/student-profile')
  @Roles('admin')
  deleteStudentProfile(@Param('id') userId: string) {
    return this.usersService.deleteStudentProfile(userId);
  }

  @Post('/parent-links')
  @Roles('admin')
  createParentLink(@Body() dto: CreateParentLinkDto) {
    return this.usersService.createParentLink(dto);
  }

  @Delete('/parent-links/:id')
  @Roles('admin')
  deleteParentLink(@Param('id') id: string) {
    return this.usersService.deleteParentLink(id);
  }

}
