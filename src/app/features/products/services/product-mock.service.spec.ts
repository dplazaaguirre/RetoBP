import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG, API_CONFIG_TOKEN } from '../../../core/config/api.config';
import { ProductMockService } from './product-mock.service';
import { TEST_PRODUCTS } from '../testing/product.fixture';

describe('ProductMockService', () => {
  let service: ProductMockService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG_TOKEN, useValue: API_CONFIG }
      ]
    });
    service = TestBed.inject(ProductMockService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads and stores mock products', async () => {
    const promise = firstValueFrom(service.getProducts());
    const request = httpMock.expectOne(API_CONFIG.mockUrl);
    request.flush(TEST_PRODUCTS);

    await expect(promise).resolves.toEqual(TEST_PRODUCTS);
    expect(localStorage.length).toBeGreaterThan(0);
  });

  it('reads products from localStorage', async () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, JSON.stringify(TEST_PRODUCTS));
    await expect(firstValueFrom(service.getProducts())).resolves.toEqual(TEST_PRODUCTS);
  });

  it('creates, updates and deletes products', async () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, JSON.stringify(TEST_PRODUCTS));
    const newProduct = { ...TEST_PRODUCTS[0], id: 'new-product' };

    await firstValueFrom(service.createProduct(newProduct));
    await expect(firstValueFrom(service.verifyId(newProduct.id))).resolves.toBe(true);

    const updated = { ...newProduct, name: 'Actualizado' };
    await firstValueFrom(service.updateProduct(updated));
    await firstValueFrom(service.deleteProduct(updated.id));
    await expect(firstValueFrom(service.verifyId(updated.id))).resolves.toBe(false);
  });

  it('rejects duplicate, missing update and missing delete', async () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, JSON.stringify(TEST_PRODUCTS));

    await expect(firstValueFrom(service.createProduct(TEST_PRODUCTS[0]))).rejects.toThrow('El ID ya existe');
    await expect(firstValueFrom(service.updateProduct({ ...TEST_PRODUCTS[0], id: 'missing' }))).rejects.toThrow('Producto no encontrado');
    await expect(firstValueFrom(service.deleteProduct('missing'))).rejects.toThrow('Producto no encontrado');
  });
});
