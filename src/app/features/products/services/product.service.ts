
import { Injectable, inject } from '@angular/core';

import {
  HttpClient,
  HttpHeaders,
  HttpErrorResponse
} from '@angular/common/http';

import {
  Observable,
  map
} from 'rxjs';

import { Product } from '../models/product';
import { ProductMockService } from './product-mock.service';

import {
  API_CONFIG_TOKEN
} from '../../../core/config/api.config';

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG_TOKEN);

  private readonly mockService =
    inject(ProductMockService);

  private readonly url =
    `${this.config.baseUrl}${this.config.productsEndpoint}`;

  private readonly headers = new HttpHeaders({
    authorId: this.config.authorId
  });

  getProducts(): Observable<Product[]> {

    if (this.config.useMock) {
      return this.mockService.getProducts();
    }

    return this.http.get<Product[]>(
      this.url,
      { headers: this.headers }
    );
  }

  getProductById(id: string): Observable<Product> {

    return this.getProducts().pipe(

      map(products => {

        const product = products.find(
          item => item.id === id
        );

        if (!product) {
          throw new Error('Producto no encontrado.');
        }

        return product;
      })
    );
  }

  createProduct(product: Product): Observable<void> {

    if (this.config.useMock) {
      return this.mockService.createProduct(product);
    }

    return this.http.post<unknown>(
      this.url,
      product,
      {
        headers: this.headers,
        observe: 'response'
      }
    ).pipe(
      map(response => {

        if (response.status === 206) {
          throw new HttpErrorResponse({
            status: response.status,
            error: response.body,
            statusText: 'Validation error'
          });
        }
      })
    );
  }

  updateProduct(product: Product): Observable<void> {

    if (this.config.useMock) {
      return this.mockService.updateProduct(product);
    }

    return this.http.put<unknown>(
      this.url,
      product,
      {
        headers: this.headers,
        observe: 'response'
      }
    ).pipe(
      map(response => {

        if (response.status === 206) {
          throw new HttpErrorResponse({
            status: response.status,
            error: response.body,
            statusText: 'Validation error'
          });
        }
      })
    );
  }

  deleteProduct(id: string): Observable<void> {

    if (this.config.useMock) {
      return this.mockService.deleteProduct(id);
    }

    return this.http.delete(
      this.url,
      {
        headers: this.headers,
        params: { id },
        responseType: 'text'
      }
    ).pipe(
      map(() => undefined)
    );
  }

  verifyId(id: string): Observable<boolean> {

    if (this.config.useMock) {
      return this.mockService.verifyId(id);
    }

    return this.http.get<boolean>(
      `${this.url}/verification`,
      {
        headers: this.headers,
        params: { id }
      }
    );
  }
}
