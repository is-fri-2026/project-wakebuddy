import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators';
import { BuddiesService } from './buddies.service';
import { BuddyLinkDto, InviteBuddyDto } from './dto/buddy.dto';

@ApiTags('buddies')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@Controller('api/buddies')
export class BuddiesController {
  constructor(private readonly buddies: BuddiesService) {}

  @Post()
  @ApiOperation({ operationId: 'inviteBuddy', summary: 'Invite a registered user as my buddy by email' })
  @ApiCreatedResponse({ type: BuddyLinkDto })
  @ApiBadRequestResponse({ description: 'Malformed JSON' })
  @ApiUnprocessableEntityResponse({ description: 'Invalid or unknown email, or inviting yourself' })
  @ApiConflictResponse({ description: 'A link with this user already exists' })
  invite(@CurrentUser() user: AuthUser, @Body() dto: InviteBuddyDto): Promise<BuddyLinkDto> {
    return this.buddies.invite(user.id, dto.email);
  }

  @Get()
  @ApiOperation({ operationId: 'listBuddies', summary: 'List my buddy links (invites sent and received)' })
  @ApiOkResponse({ type: [BuddyLinkDto] })
  list(@CurrentUser() user: AuthUser): Promise<BuddyLinkDto[]> {
    return this.buddies.list(user.id);
  }

  @Post(':id/accept')
  @HttpCode(200)
  @ApiOperation({ operationId: 'acceptBuddy', summary: 'Accept a buddy invite sent to me' })
  @ApiOkResponse({ type: BuddyLinkDto })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiNotFoundResponse({ description: 'No such invite for this user' })
  accept(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<BuddyLinkDto> {
    return this.buddies.accept(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ operationId: 'removeBuddy', summary: 'Decline an invite or remove a buddy' })
  @ApiNoContentResponse({ description: 'Removed' })
  @ApiBadRequestResponse({ description: 'Invalid id' })
  @ApiNotFoundResponse({ description: 'No such link for this user' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.buddies.remove(user.id, id);
  }
}
