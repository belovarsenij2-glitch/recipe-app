import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root(): {
    ok: boolean;
    service: string;
    endpoints: string[];
  } {
    return {
      ok: true,
      service: 'recipe-api',
      endpoints: ['/products', '/recipes/match', '/users/me'],
    };
  }
}
