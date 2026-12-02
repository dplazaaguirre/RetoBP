import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { Product } from '../models/product';
import { ProductService } from '../services/product.service';
import { API_CONFIG_TOKEN } from '../../../core/config/api.config';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-product-list',
  imports: [DatePipe, RouterLink],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css'
})
export class ProductList implements OnInit {

  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly isMockMode = inject(API_CONFIG_TOKEN).useMock;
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


  readonly activeMenuId = signal<string | null>(null);

  readonly selectedProduct = signal<Product | null>(null);

  readonly isDeleting = signal(false);

  readonly deleteError = signal('');

  readonly successMessage = signal('');

  private readonly deleteDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>(
      'deleteDialog'
    );

  toggleMenu(id: string): void {

    this.activeMenuId.update(currentId =>
      currentId === id ? null : id
    );
  }

  closeMenu(): void {
    this.activeMenuId.set(null);
  }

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


openDeleteModal(product: Product): void {

  this.closeMenu();

  this.selectedProduct.set(product);

  this.deleteError.set('');
  this.successMessage.set('');

  this.deleteDialog().nativeElement.showModal();
}

closeDeleteModal(): void {

  if (this.isDeleting()) {
    return;
  }

  this.deleteDialog().nativeElement.close();

  this.selectedProduct.set(null);
  this.deleteError.set('');
}

onDeleteDialogCancel(event: Event): void {

  event.preventDefault();

  this.closeDeleteModal();
}

confirmDelete(): void {

  const product = this.selectedProduct();

  if (!product || this.isDeleting()) {
    return;
  }

  this.isDeleting.set(true);
  this.deleteError.set('');

  this.productService.deleteProduct(product.id)
    .pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() =>
        this.isDeleting.set(false)
      )

    ).subscribe({

      next: () => {

        this.products.update(products =>
          products.filter(
            item => item.id !== product.id
          )
        );

        this.isDeleting.set(false);

        this.closeDeleteModal();

        this.successMessage.set(
          'Producto eliminado correctamente.'
        );
      },

      error: () => {

        this.deleteError.set(
          'No se pudo eliminar el producto. Inténtalo nuevamente.'
        );
      }
    });
}

}


