
import { Product } from '../models/product';

export const TEST_PRODUCTS: Product[] = [
  {
    id: 'trj-crd',
    name: 'Tarjeta de crédito',
    description: 'Tarjeta de consumo',
    logo: '/images/card.png',
    date_release: '2026-12-01',
    date_revision: '2027-12-01'
  },
  {
    id: 'cta-ahr',
    name: 'Cuenta de ahorros',
    description: 'Ahorro personal',
    logo: '',
    date_release: '2026-12-02',
    date_revision: '2027-12-02'
  },
  {
    id: 'crd-hip',
    name: 'Crédito hipotecario',
    description: 'Financiamiento de vivienda',
    logo: '',
    date_release: '2026-12-03',
    date_revision: '2027-12-03'
  }
];

export function createTestProducts(
  count: number
): Product[] {

  return Array.from(
    { length: count },
    (_, index) => ({
      id: `product-${index + 1}`,
      name: `Producto ${index + 1}`,
      description: `Descripción ${index + 1}`,
      logo: '',
      date_release: '2026-12-01',
      date_revision: '2027-12-01'
    })
  );
}
