
import { InjectionToken } from '@angular/core';

export interface ApiConfig {
  readonly baseUrl: string;
  readonly productsEndpoint: string;
  readonly authorId: string;
  readonly mockUrl: string;
  readonly useMock: boolean;
}

export const API_CONFIG: ApiConfig = {
  baseUrl: 'https://tribu-ti-staffing-desarrollo-afangwbmcrhucqfh.z01.azurefd.net/ipf-msa-productosfinancieros',
  productsEndpoint: '/bp/products',
  authorId: '8261047',
  mockUrl: '/mocks/products.json',
  useMock: true
};

export const API_CONFIG_TOKEN =
  new InjectionToken<ApiConfig>('API_CONFIG', {
    providedIn: 'root',
    factory: () => API_CONFIG
  });
