import { Injectable, computed, signal } from '@angular/core';
import {
  MatchResultType,
  ProductType,
  RecipeType,
} from '../interfaces/interfaces';
import { apiGet, apiPost } from './http';

@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly allProducts = signal<ProductType[]>([]);
  readonly myProductIds = signal<string[]>([]);
  readonly matches = signal<MatchResultType[]>([]);

  readonly fullMatches = computed(() =>
    this.matches().filter((match) => match.percent === 100),
  );

  readonly almostReadyMatches = computed(() =>
    this.matches().filter((match) => match.almostReady && match.percent < 100),
  );

  readonly otherMatches = computed(() =>
    this.matches().filter((match) => !match.almostReady && match.percent < 100),
  );

  async loadProducts(): Promise<void> {
    this.allProducts.set(await apiGet<ProductType[]>('/products'));
  }

  async loadMyProducts(): Promise<void> {
    this.myProductIds.set(await apiGet<string[]>('/products/mine'));
  }

  async toggleProduct(id: string): Promise<void> {
    const previous = this.myProductIds();
    const has = !previous.includes(id);

    this.myProductIds.set(
      has ? [...previous, id] : previous.filter((productId) => productId !== id),
    );

    try {
      await apiPost<string[]>('/products/mine', { productId: id, has });
    } catch (error) {
      this.myProductIds.set(previous);
      console.error(error);
    }
  }

  async loadMatches(): Promise<void> {
    this.matches.set(await apiGet<MatchResultType[]>('/recipes/match'));
  }

  pickRecipe(id: string): Promise<RecipeType> {
    return apiPost<RecipeType>(`/recipes/${id}/pick`);
  }

  getRecipeById(id: string): Promise<RecipeType> {
    return apiGet<RecipeType>(`/recipes/${id}`);
  }
}
