import { Controller, Get, Post, Put, Param, Body, Req, UseGuards, Query } from '@nestjs/common';
import { IsString, IsInt, Min, Max, MaxLength } from 'class-validator';
import { AuthGuard } from '../auth/auth.guard';
import { ChatService } from './chat.service';

class CreateConversationDto {
  @IsString() tutor_id: string;
}

class SendMessageDto {
  @IsString()
  @MaxLength(2000)
  content: string;
}

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  listConversations(@Req() req: any) {
    return this.chatService.listConversations(req.user.id);
  }

  @Post('conversations')
  createConversation(@Body() dto: CreateConversationDto, @Req() req: any) {
    return this.chatService.getOrCreateConversation(req.user.id, dto.tutor_id);
  }

  @Get('conversations/:id/messages')
  listMessages(@Param('id') id: string, @Req() req: any) {
    return this.chatService.listMessages(id, req.user.id);
  }

  @Post('conversations/:id/messages')
  sendMessage(@Param('id') id: string, @Body() dto: SendMessageDto, @Req() req: any) {
    return this.chatService.sendMessage(id, req.user.id, dto.content);
  }

  @Put('conversations/:id/read')
  markAsRead(@Param('id') id: string, @Req() req: any) {
    return this.chatService.markAsRead(id, req.user.id);
  }
}
