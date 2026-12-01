
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Product } from '../models/product';
import { API_CONFIG } from '../../../core/config/api.config';

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private readonly http = inject(HttpClient);

  getProducts(): Observable<Product[]> {

    if (API_CONFIG.useMock) {
      return this.http.get<Product[]>(API_CONFIG.mockUrl);
    }

    const url =
      `${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`;

    return this.http.get<Product[]>(url, {
      headers: {
        authorId: API_CONFIG.authorId
      }
    });
  }
}
