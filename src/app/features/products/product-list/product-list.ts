
import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
  computed  
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { Product } from '../models/product';
import { ProductService } from '../services/product.service';
import { API_CONFIG } from '../../../core/config/api.config';

@Component({
  selector: 'app-product-list',
  imports: [DatePipe],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css'
})
export class ProductList implements OnInit {

  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly isMockMode = API_CONFIG.useMock;
  readonly searchTerm = signal('');
  readonly pageSize = signal(5);
  readonly pageSizeOptions = [5, 10, 20] as const;

  readonly filteredProducts = computed(() => {
  const term = this.normalizeText(this.searchTerm());

  return this.products().filter(product =>
    this.normalizeText(product.name).includes(term) ||
    this.normalizeText(product.description).includes(term)
  );
});

  readonly visibleProducts = computed(() =>
    this.filteredProducts().slice(0, this.pageSize())
  );

  readonly resultsCount = computed(() =>
  this.visibleProducts().length
);

  private normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onPageSizeChange(value: string): void {
  const size = Number(value);

  if (size === 5 || size === 10 || size === 20) {
    this.pageSize.set(size);
  }
}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.products.set([]);

    this.productService.getProducts()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: (products) => {
          this.products.set(products);
        },
        error: () => {
          this.errorMessage.set(
            'No se pudieron cargar los productos. Inténtalo nuevamente.'
          );
        }
      });
  }
}
