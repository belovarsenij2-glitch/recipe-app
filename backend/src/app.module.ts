import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { RecipesModule } from './recipes/recipes.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [UsersModule, RecipesModule],
  controllers: [AppController],
})
export class AppModule {}
