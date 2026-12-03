import { Controller, Get, Post, Put, Delete, Patch, Param, Body, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { AdminPermissionGuard } from '../../common/admin-permission.guard';
import { Permissions } from '../../common/permissions.decorator';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard, AdminPermissionGuard)
@Roles('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @Permissions('stats.read')
  getStats(@Req() req: any) {
    return this.adminService.getStats(req.user);
  }

  // ── Tutor Management ───────────────────────────────────────

  @Put('tutors/:id/verify')
  @Permissions('tutors.verify')
  verifyTutor(@Param('id') id: string, @Body('is_verified') isVerified: boolean, @Req() req: any) {
    return this.adminService.toggleTutorVerification(id, isVerified, req.user);
  }

  @Put('tutors/:id/restrict')
  @Permissions('tutors.restrict')
  restrictTutor(@Param('id') id: string, @Body('restricted') restricted: boolean, @Req() req: any) {
    return this.adminService.toggleTutorRestriction(id, restricted, req.user);
  }

  // ── User Management ────────────────────────────────────────

  @Get('users')
  @Permissions('users.read')
  listUsers(@Query('search') search: string, @Query('role') role: string, @Query('page') page: string, @Query('limit') limit: string) {
    return this.adminService.listUsers({ search, role, page: Number(page) || 1, limit: Math.min(Number(limit) || 20, 100) });
  }

  @Get('users/:id')
  @Permissions('users.read')
  getUser(@Param('id') id: string) {
    return this.adminService.getUserDetail(id);
  }

  @Put('users/:id/suspend')
  @Permissions('users.suspend')
  suspendUser(@Param('id') id: string, @Body('suspended') suspended: boolean, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.suspendUser(id, suspended, reason, req.user);
  }

  @Post('users/:id/delete')
  @Permissions('users.delete')
  deleteUser(@Param('id') id: string, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.deleteUser(id, reason, req.user);
  }

  @Post('users/:id/impersonate')
  @Permissions('users.impersonate')
  impersonateUser(@Param('id') id: string, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.impersonateUser(id, reason, req.user);
  }

  // ── Feature Flags ──────────────────────────────────────────

  @Get('feature-flags')
  @Permissions('feature_flags')
  listFeatureFlags() {
    return this.adminService.listFeatureFlags();
  }

  @Post('feature-flags')
  @Permissions('feature_flags')
  createFeatureFlag(@Body() body: any, @Req() req: any) {
    return this.adminService.createFeatureFlag(body, req.user);
  }

  @Put('feature-flags/:key')
  @Permissions('feature_flags')
  updateFeatureFlag(@Param('key') key: string, @Body() body: any, @Req() req: any) {
    return this.adminService.updateFeatureFlag(key, body, req.user);
  }

  @Delete('feature-flags/:key')
  @Permissions('feature_flags')
  deleteFeatureFlag(@Param('key') key: string, @Req() req: any) {
    return this.adminService.deleteFeatureFlag(key, req.user);
  }

  // ── Audit Log ──────────────────────────────────────────────

  @Get('audit-log')
  @Permissions('audit.read')
  listAuditLog(
    @Query('action') action: string,
    @Query('actor_id') actorId: string,
    @Query('target_type') targetType: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    return this.adminService.listAuditLog({ action, actorId, targetType, from, to, page: Number(page) || 1, limit: Math.min(Number(limit) || 50, 100) });
  }

  // ── Reviews ────────────────────────────────────────────────

  @Get('reviews')
  @Permissions('reviews.read')
  listReviews(@Query('page') page: string, @Query('limit') limit: string) {
    return this.adminService.listReviews(Number(page) || 1, Math.min(Number(limit) || 20, 100));
  }

  @Put('reviews/:id/hide')
  @Permissions('reviews.moderate')
  hideReview(@Param('id') id: string, @Body('hidden') hidden: boolean, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.hideReview(id, hidden, reason, req.user);
  }

  // ── Support Tickets ────────────────────────────────────────

  @Get('tickets')
  @Permissions('tickets.read')
  listTickets(@Query('status') status: string, @Query('page') page: string, @Query('limit') limit: string) {
    return this.adminService.listTickets(status, Number(page) || 1, Math.min(Number(limit) || 20, 100));
  }

  @Put('tickets/:id')
  @Permissions('tickets.respond')
  updateTicket(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.adminService.updateTicket(id, body, req.user);
  }

  @Post('tickets/:id/messages')
  @Permissions('tickets.respond')
  addTicketMessage(@Param('id') id: string, @Body('message') message: string, @Body('is_internal') isInternal: boolean, @Req() req: any) {
    return this.adminService.addTicketMessage(id, message, isInternal, req.user);
  }

  // ── Payments Refund ────────────────────────────────────────

  @Post('payments/:id/refund')
  @Permissions('payments.refund')
  refundPayment(@Param('id') id: string, @Body('amount') amount: number, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.refundPayment(id, amount, reason, req.user);
  }

  // ── Resources ─────────────────────────────────────────────

  @Get('resources')
  @Permissions('resources.read')
  listResources(@Query('page') page: string, @Query('limit') limit: string, @Query('type') type: string) {
    return this.adminService.listResources(Number(page) || 1, Math.min(Number(limit) || 20, 100), type);
  }

  @Post('resources')
  @Permissions('resources.create')
  createResource(@Body() body: any, @Req() req: any) {
    return this.adminService.createResource(body, req.user);
  }

  @Put('resources/:id')
  @Permissions('resources.update')
  updateResource(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.adminService.updateResource(id, body, req.user);
  }

  @Post('resources/:id/delete')
  @Permissions('resources.delete')
  deleteResource(@Param('id') id: string, @Body('reason') reason: string, @Req() req: any) {
    return this.adminService.deleteResource(id, reason, req.user);
  }

  // ── App Versions ───────────────────────────────────────────

  @Get('releases')
  @Permissions('*')
  listReleases() {
    return this.adminService.listReleases();
  }

  @Post('releases')
  @Permissions('*')
  createRelease(@Body() body: any, @Req() req: any) {
    return this.adminService.createRelease(body, req.user);
  }

  @Put('releases/:id')
  @Permissions('*')
  updateRelease(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.adminService.updateRelease(id, body, req.user);
  }

  @Post('releases/:id/deactivate')
  @Permissions('*')
  deactivateRelease(@Param('id') id: string, @Req() req: any) {
    return this.adminService.deactivateRelease(id, req.user);
  }
}
