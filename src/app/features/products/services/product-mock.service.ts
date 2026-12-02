
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  Observable,
  defer,
  of,
  map,
  tap
} from 'rxjs';

import { Product } from '../models/product';
import { API_CONFIG_TOKEN } from '../../../core/config/api.config';

@Injectable({
  providedIn: 'root'
})
export class ProductMockService {

  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG_TOKEN);

  private readonly storageKey =
    `financial-products-${this.config.authorId}`;

  getProducts(): Observable<Product[]> {

    return defer(() => {

      const stored = localStorage.getItem(
        this.storageKey
      );

      if (stored !== null) {
        return of(JSON.parse(stored) as Product[]);
      }

      return this.http.get<Product[]>(
        this.config.mockUrl
      ).pipe(
        tap(products => this.saveProducts(products))
      );
    });
  }

  createProduct(product: Product): Observable<void> {

    return this.getProducts().pipe(

      map(products => {

        const exists = products.some(
          item => item.id === product.id
        );

        if (exists) {
          throw new Error('El ID ya existe.');
        }

        this.saveProducts([
          ...products,
          product
        ]);
      })
    );
  }

  updateProduct(product: Product): Observable<void> {

    return this.getProducts().pipe(

      map(products => {

        const exists = products.some(
          item => item.id === product.id
        );

        if (!exists) {
          throw new Error('Producto no encontrado.');
        }

        const updatedProducts = products.map(
          item => item.id === product.id
            ? product
            : item
        );

        this.saveProducts(updatedProducts);
      })
    );
  }

  deleteProduct(id: string): Observable<void> {

    return this.getProducts().pipe(

      map(products => {

        const exists = products.some(
          item => item.id === id
        );

        if (!exists) {
          throw new Error('Producto no encontrado.');
        }

        const updatedProducts = products.filter(
          item => item.id !== id
        );

        this.saveProducts(updatedProducts);
      })
    );
  }

  verifyId(id: string): Observable<boolean> {

    return this.getProducts().pipe(

      map(products =>
        products.some(product => product.id === id)
      )
    );
  }

  private saveProducts(products: Product[]): void {

    localStorage.setItem(
      this.storageKey,
      JSON.stringify(products)
    );
  }
}
