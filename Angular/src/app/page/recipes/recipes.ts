import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatchResultType } from '../../shared/interfaces/interfaces';
import { ApiService } from '../../shared/services/api.service';
import { AuthService } from '../../shared/services/auth.service';

export const RECIPE_CATEGORIES = [
  'сытное',
  'вегетарианское',
  'постное',
  'духовка',
  'гарнир',
  'завтрак',
] as const;

@Component({
  selector: 'app-recipes',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './recipes.html',
  styleUrl: './recipes.css',
})
export class Recipes implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly categories = RECIPE_CATEGORIES;
  readonly activeCategory = signal<string | null>(null);
  readonly expandedId = signal<string | null>(null);
  readonly loaded = signal(false);
  readonly products = this.api.allProducts;
  readonly isAdmin = this.auth.isAdmin;

  readonly fullMatches = computed(() =>
    this.api.fullMatches().filter((match) => this.inCategory(match)),
  );

  readonly almostReadyMatches = computed(() =>
    this.api.almostReadyMatches().filter((match) => this.inCategory(match)),
  );

  readonly otherMatches = computed(() =>
    this.api.otherMatches().filter((match) => this.inCategory(match)),
  );

  readonly totalPicks = computed(() =>
    this.api
      .matches()
      .reduce((sum, match) => sum + (match.recipe.pickCount ?? 0), 0),
  );

  readonly topRecipe = computed(() => {
    const matches = this.api.matches();

    return matches.length
      ? matches.reduce((best, match) =>
          (match.recipe.pickCount ?? 0) > (best.recipe.pickCount ?? 0)
            ? match
            : best,
        )
      : null;
  });

  ngOnInit(): void {
    void this.load();
  }

  inCategory(match: MatchResultType): boolean {
    const category = this.activeCategory();
    return !category || match.recipe.tags.includes(category);
  }

  setCategory(category: string | null): void {
    this.activeCategory.set(category);
  }

  isPopular(match: MatchResultType): boolean {
    const top = this.topRecipe();
    return top !== null && top.recipe.id === match.recipe.id;
  }

  isExpanded(id: string): boolean {
    return this.expandedId() === id;
  }

  toggle(id: string): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  productName(id: string): string {
    return this.products().find((product) => product.id === id)?.name ?? id;
  }

  missingNames(match: MatchResultType): string {
    return match.missing.map((product) => product.name).join(', ');
  }

  async pickRecipe(id: string): Promise<void> {
    try {
      await this.api.pickRecipe(id);
      await this.api.loadMatches();
    } catch (error) {
      console.error(error);
    }
  }

  private async load(): Promise<void> {
    try {
      await Promise.all([this.api.loadProducts(), this.api.loadMatches()]);
    } catch (error) {
      console.error(error);
    } finally {
      this.loaded.set(true);
    }
  }
}
