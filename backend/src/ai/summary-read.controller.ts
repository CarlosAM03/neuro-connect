import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, SafeUser } from '../auth/auth.guard';
import { AiSummaryService } from './ai-summary.service';
import {
  GenerateSummaryDto,
  SummaryGenerationAvailability,
  SummaryReadResponse,
} from './summary-read.dto';

@ApiTags('AI summaries')
@ApiBearerAuth()
@Controller('ai/summaries')
export class SummaryReadController {
  constructor(private readonly summaries: AiSummaryService) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [SummaryReadResponse] })
  list(@CurrentUser() user: SafeUser) {
    return this.summaries.list(user.id);
  }
  @Get('availability')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SummaryGenerationAvailability })
  availability(@CurrentUser() user: SafeUser) {
    return { available: this.summaries.generationAvailable(user.id) };
  }
  @Get(':summaryId')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SummaryReadResponse })
  detail(
    @CurrentUser() user: SafeUser,
    @Param('summaryId', ParseUUIDPipe) id: string,
  ) {
    return this.summaries.detail(user.id, id);
  }
  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({ type: SummaryReadResponse })
  @ApiResponse({
    status: 400,
    description: 'Synthetic data confirmation required',
  })
  @ApiResponse({ status: 409, description: 'Generation already in progress' })
  @ApiResponse({ status: 429, description: 'Generation rate limited' })
  @ApiResponse({
    status: 503,
    description: 'Generation disabled or provider unavailable',
  })
  generate(@CurrentUser() user: SafeUser, @Body() body: GenerateSummaryDto) {
    return this.summaries.generate(user.id, body.syntheticDataConfirmed);
  }
}
