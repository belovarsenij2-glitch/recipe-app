import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post('register')
  register(
    @Body() body: { email: string; password: string; name: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.users.register(body.email, body.password, body.name, res);
  }

  @Post('login')
  login(
    @Body() body: { email: string; password: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.users.login(body.email, body.password, res);
  }

  @Get('me')
  getMe(@Req() req: Request) {
    return this.users.getMe(req);
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    this.users.endSession(res);
    return { ok: true };
  }
}
