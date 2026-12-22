import { Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DemoService } from './demo.service';

@ApiTags('Demo')
@Controller('demo')
export class DemoController {
  constructor(private readonly demoService: DemoService) {}

  @ApiOperation({
    summary: 'Get temporary tokens for an administrator and the players',
  })
  @Post('session')
  createSession() {
    return this.demoService.createSession();
  }
}
