import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  UserModelDTO,
  UserProductModelDTO,
} from '../users/dto/models';

export interface NutritionType {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface ProductType {
  id: string;
  name: string;
  category: string;
  nutrition: NutritionType;
}

export interface IngredientType {
  productId: string;
  amount: string;
}

export interface RecipeType {
  id: string;
  title: string;
  cookingTimeMin: number;
  tags: string[];
  ingredients: IngredientType[];
  steps: string[];
  pickCount?: number;
}

export interface MatchResultType {
  recipe: RecipeType;
  percent: number;
  missing: ProductType[];
  almostReady: boolean;
}

const JSON_SERVER_URL = process.env.JSON_SERVER_URL ?? 'http://localhost:3001';

@Injectable()
export class DatabaseService {
  async getAllProducts(): Promise<ProductType[]> {
    return this.read<ProductType[]>('products');
  }

  async getAllRecipes(): Promise<RecipeType[]> {
    return this.read<RecipeType[]>('recipes');
  }

  async getRecipeById(id: string): Promise<RecipeType | undefined> {
    const response = await fetch(
      `${JSON_SERVER_URL}/recipes/${encodeURIComponent(id)}`,
    );

    if (response.status === 404) {
      return undefined;
    }

    if (!response.ok) {
      throw new Error(`json-server recipes/${id}: ${response.status}`);
    }

    return response.json() as Promise<RecipeType>;
  }

  async updateRecipe(recipe: RecipeType): Promise<RecipeType> {
    return this.patch<RecipeType>(
      `recipes/${encodeURIComponent(recipe.id)}`,
      recipe,
    );
  }

  async getUserProductIds(userId: string): Promise<string[]> {
    const rows = await this.read<UserProductModelDTO[]>('userProducts');
    return rows
      .filter((row) => row.userId === userId)
      .map((row) => row.productId);
  }

  async setUserProduct(
    userId: string,
    productId: string,
    has: boolean,
  ): Promise<string[]> {
    const rows = await this.read<UserProductModelDTO[]>('userProducts');
    const next = rows.filter(
      (row) => !(row.userId === userId && row.productId === productId),
    );

    if (has) {
      next.push({ userId, productId });
    }

    await this.write('userProducts', next);
    return next
      .filter((row) => row.userId === userId)
      .map((row) => row.productId);
  }

  async getUserByEmail(email: string): Promise<UserModelDTO | undefined> {
    const users = await this.read<UserModelDTO[]>(
      `users?email=${encodeURIComponent(email)}`,
    );
    return users[0];
  }

  async getUserById(id: string): Promise<UserModelDTO | undefined> {
    const users = await this.read<UserModelDTO[]>(
      `users?id=${encodeURIComponent(id)}`,
    );
    return users[0];
  }

  async createUser(user: Omit<UserModelDTO, 'id'>): Promise<UserModelDTO> {
    return this.post<UserModelDTO>('users', {
      id: randomUUID(),
      ...user,
    });
  }

  private async read<T>(resource: string): Promise<T> {
    const response = await fetch(`${JSON_SERVER_URL}/${resource}`);
    if (!response.ok) {
      throw new Error(`json-server ${resource}: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  private async write(resource: string, value: unknown): Promise<void> {
    const response = await fetch(`${JSON_SERVER_URL}/${resource}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!response.ok) {
      throw new Error(`json-server ${resource}: ${response.status}`);
    }
  }

  private async post<T>(resource: string, value: unknown): Promise<T> {
    const response = await fetch(`${JSON_SERVER_URL}/${resource}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!response.ok) {
      throw new Error(`json-server ${resource}: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  private async patch<T>(resource: string, value: unknown): Promise<T> {
    const response = await fetch(`${JSON_SERVER_URL}/${resource}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!response.ok) {
      throw new Error(`json-server ${resource}: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }
}
