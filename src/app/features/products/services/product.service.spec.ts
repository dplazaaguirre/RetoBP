
import { TestBed } from '@angular/core/testing';

import {
  provideHttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { ProductService } from './product.service';

import {
  API_CONFIG,
  API_CONFIG_TOKEN
} from '../../../core/config/api.config';

import {
  TEST_PRODUCTS
} from '../testing/product.fixture';

describe('ProductService', () => {

  let service: ProductService;
  let httpMock: HttpTestingController;

  function configureService(useMock: boolean): void {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductService,
        {
          provide: API_CONFIG_TOKEN,
          useValue: {
            ...API_CONFIG,
            useMock
          }
        }
      ]
    });

    service = TestBed.inject(ProductService);

    httpMock = TestBed.inject(
      HttpTestingController
    );
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the service', () => {
    configureService(true);

    expect(service).toBeTruthy();
  });

  it('should retrieve products in mock mode', () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, JSON.stringify(TEST_PRODUCTS));
    configureService(true);

    service.getProducts().subscribe(products => {
      expect(products).toEqual(TEST_PRODUCTS);
      expect(products.length).toBe(3);
    });
  });

  it('should retrieve products from the real API', () => {

    configureService(false);

    const url =
      `${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`;

    service.getProducts().subscribe(products => {
      expect(products).toEqual(TEST_PRODUCTS);
    });

    const request = httpMock.expectOne(url);

    expect(request.request.method).toBe('GET');

    expect(
      request.request.headers.get('authorId')
    ).toBe(API_CONFIG.authorId);

    request.flush(TEST_PRODUCTS);
  });

  it('should return an empty array', () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, '[]');
    configureService(true);

    service.getProducts().subscribe(products => {
      expect(products).toEqual([]);
    });
  });

  it('should propagate HTTP 503 errors', () => {

    configureService(false);

    const url =
      `${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`;

    const errorHandler = jest.fn();

    service.getProducts().subscribe({
      next: () => {
        throw new Error('Expected an HTTP error');
      },
      error: errorHandler
    });

    const request = httpMock.expectOne(url);

    request.flush(null, {
      status: 503,
      statusText: 'Service Unavailable'
    });

    expect(errorHandler).toHaveBeenCalledTimes(1);

    const error =
      errorHandler.mock.calls[0][0] as HttpErrorResponse;

    expect(error.status).toBe(503);
  });

  it('should find a product and throw when missing', () => {
    localStorage.setItem(`financial-products-${API_CONFIG.authorId}`, JSON.stringify(TEST_PRODUCTS));
    configureService(true);

    service.getProductById('trj-crd').subscribe(product => {
      expect(product.id).toBe('trj-crd');
    });

    service.getProductById('missing').subscribe({
      error: error => expect(error.message).toBe('Producto no encontrado.')
    });
  });

  it('should create and update products in real mode', () => {
    configureService(false);

    service.createProduct(TEST_PRODUCTS[0]).subscribe();
    const createRequest = httpMock.expectOne(`${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`);
    expect(createRequest.request.method).toBe('POST');
    createRequest.flush(null, { status: 200, statusText: 'OK' });

    service.updateProduct(TEST_PRODUCTS[0]).subscribe();
    const updateRequest = httpMock.expectOne(`${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`);
    expect(updateRequest.request.method).toBe('PUT');
    updateRequest.flush(null, { status: 200, statusText: 'OK' });
  });

  it('should report create and update validation responses', () => {
    configureService(false);

    service.createProduct(TEST_PRODUCTS[0]).subscribe({ error: error => expect(error.status).toBe(206) });
    httpMock.expectOne(`${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`)
      .flush({ message: 'validation' }, { status: 206, statusText: 'Validation error' });

    service.updateProduct(TEST_PRODUCTS[0]).subscribe({ error: error => expect(error.status).toBe(206) });
    httpMock.expectOne(`${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}`)
      .flush({ message: 'validation' }, { status: 206, statusText: 'Validation error' });
  });

  it('should delete a product and verify an id', () => {
    configureService(false);

    service.deleteProduct('trj-crd').subscribe();
    const deleteRequest = httpMock.expectOne(request =>
      request.url === `${API_CONFIG.baseUrl}${API_CONFIG.productsEndpoint}` &&
      request.params.get('id') === 'trj-crd'
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush('deleted');

    service.verifyId('trj-crd').subscribe(result => expect(result).toBe(false));
    const verifyRequest = httpMock.expectOne(request =>
      request.url.includes('/verification') && request.params.get('id') === 'trj-crd'
    );
    verifyRequest.flush(false);
  });

});
