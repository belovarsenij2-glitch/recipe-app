import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { DatabaseService } from './database.service';
import { RecipesController } from './recipes.controller';
import { RecipesService } from './recipes.service';

@Module({
  imports: [UsersModule],
  controllers: [RecipesController],
  providers: [RecipesService, DatabaseService],
})
export class RecipesModule {}
