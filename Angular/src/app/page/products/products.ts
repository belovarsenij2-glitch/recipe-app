import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductType } from '../../shared/interfaces/interfaces';
import { ApiService } from '../../shared/services/api.service';

@Component({
  selector: 'app-products',
  imports: [RouterLink],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class Products implements OnInit {
  private readonly api = inject(ApiService);

  readonly products = this.api.allProducts;
  readonly myProductIds = this.api.myProductIds;

  readonly groups = computed(() => {
    const groups = new Map<string, ProductType[]>();

    for (const product of this.products()) {
      const categoryProducts = groups.get(product.category);
      if (categoryProducts) {
        categoryProducts.push(product);
      } else {
        groups.set(product.category, [product]);
      }
    }

    return Array.from(groups, ([category, products]) => ({
      category,
      products,
    }));
  });

  ngOnInit(): void {
    void Promise.all([
      this.api.loadProducts(),
      this.api.loadMyProducts(),
    ]).catch((error) => console.error(error));
  }

  isMine(id: string): boolean {
    return this.myProductIds().includes(id);
  }

  toggle(id: string): void {
    void this.api.toggleProduct(id);
  }
}
