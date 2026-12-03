import { Controller, Get, Post, Put, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { QuestionsService } from './questions.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString } from 'class-validator';

class CreateQuestionDto {
  @IsString() tutor_id: string; @IsString() subject: string; @IsString() question: string;
}

class AnswerQuestionDto {
  @IsString() answer: string;
}

@Controller('questions')
@UseGuards(AuthGuard)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  list(@Query() pagination: OffsetPaginationDto, @Query('tutor_id') tutorId?: string) {
    return this.questionsService.list(pagination, tutorId);
  }

  @Post()
  create(@Body() dto: CreateQuestionDto, @Req() req: any) {
    return this.questionsService.create(req.user.id, dto);
  }

  @Put(':id/answer')
  answer(@Param('id') id: string, @Body() dto: AnswerQuestionDto, @Req() req: any) {
    return this.questionsService.answer(id, req.user.id, dto.answer);
  }
}
