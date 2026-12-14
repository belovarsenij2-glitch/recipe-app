import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DatabaseService,
  MatchResultType,
  ProductType,
  RecipeType,
} from './database.service';

function matchRecipe(
  recipe: RecipeType,
  haveIds: Set<string>,
  allProducts: ProductType[],
): MatchResultType {
  const missingIds = recipe.ingredients
    .map((ingredient) => ingredient.productId)
    .filter((id) => !haveIds.has(id));

  const percent = Math.round(
    ((recipe.ingredients.length - missingIds.length) /
      recipe.ingredients.length) *
      100,
  );

  const missing = allProducts.filter((product) =>
    missingIds.includes(product.id),
  );

  return {
    recipe,
    percent,
    missing,
    almostReady: missingIds.length === 1,
  };
}

@Injectable()
export class RecipesService {
  constructor(private readonly database: DatabaseService) {}

  getProducts(): Promise<ProductType[]> {
    return this.database.getAllProducts();
  }

  getMyProductIds(userId: string): Promise<string[]> {
    return this.database.getUserProductIds(userId);
  }

  setUserProduct(
    userId: string,
    productId: string,
    has: boolean,
  ): Promise<string[]> {
    return this.database.setUserProduct(userId, productId, has);
  }

  async getMatches(userId: string): Promise<MatchResultType[]> {
    const [recipes, userProductIds, products] = await Promise.all([
      this.database.getAllRecipes(),
      this.database.getUserProductIds(userId),
      this.database.getAllProducts(),
    ]);

    const haveIds = new Set(userProductIds);

    return recipes
      .map((recipe) => matchRecipe(recipe, haveIds, products))
      .sort(
        (a, b) =>
          b.percent - a.percent ||
          (b.recipe.pickCount ?? 0) - (a.recipe.pickCount ?? 0) ||
          Number(b.almostReady) - Number(a.almostReady),
      );
  }

  async getRecipe(id: string): Promise<RecipeType | undefined> {
    return this.database.getRecipeById(id);
  }

  async incrementPick(id: string): Promise<RecipeType> {
    const recipe = await this.database.getRecipeById(id);

    if (!recipe) {
      throw new NotFoundException('Рецепт не найден');
    }

    return this.database.updateRecipe({
      ...recipe,
      pickCount: (recipe.pickCount ?? 0) + 1,
    });
  }
}
