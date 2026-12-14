import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import { RecipeType } from './database.service';
import { RecipesService } from './recipes.service';

@Controller()
export class RecipesController {
  constructor(
    private readonly recipes: RecipesService,
    private readonly users: UsersService,
  ) {}

  @Get('products')
  getProducts() {
    return this.recipes.getProducts();
  }

  @Get('products/mine')
  getMyProducts(@Req() req: Request) {
    return this.recipes.getMyProductIds(
      this.users.userIdFromRequest(req),
    );
  }

  @Post('products/mine')
  setMyProduct(
    @Body() body: { productId: string; has: boolean },
    @Req() req: Request,
  ) {
    return this.recipes.setUserProduct(
      this.users.userIdFromRequest(req),
      body.productId,
      body.has,
    );
  }

  @Get('recipes/match')
  getMatches(@Req() req: Request) {
    return this.recipes.getMatches(this.users.userIdFromRequest(req));
  }

  @Post('recipes/:id/pick')
  pickRecipe(@Param('id') id: string, @Req() req: Request) {
    this.users.userIdFromRequest(req);
    return this.recipes.incrementPick(id);
  }

  @Get('recipes/:id')
  async getRecipe(@Param('id') id: string): Promise<RecipeType> {
    const recipe = await this.recipes.getRecipe(id);

    if (!recipe) {
      throw new NotFoundException('Рецепт не найден');
    }

    return recipe;
  }
}
