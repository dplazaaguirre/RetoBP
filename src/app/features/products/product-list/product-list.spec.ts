import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ProductList } from './product-list';
import { ProductService } from '../services/product.service';
import { TEST_PRODUCTS, createTestProducts } from '../testing/product.fixture';

describe('ProductList', () => {
  let fixture: ComponentFixture<ProductList>;
  let component: ProductList;
  let service: {
    getProducts: jest.Mock;
    deleteProduct: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      getProducts: jest.fn().mockReturnValue(of(TEST_PRODUCTS)),
      deleteProduct: jest.fn().mockReturnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [ProductList],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: service }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductList);
    component = fixture.componentInstance;
  });

  it('creates and loads products once', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(service.getProducts).toHaveBeenCalledTimes(1);
    expect(component.products()).toEqual(TEST_PRODUCTS);
    expect(component.isLoading()).toBe(false);
  });

  it.each([
    ['hipotecario', 'crd-hip'],
    ['vivienda', 'crd-hip'],
    ['CUENTA', 'cta-ahr'],
    ['credito', 'crd-hip'],
    ['  credito  ', 'crd-hip']
  ])('filters by "%s"', (term, id) => {
    fixture.detectChanges();
    component.onSearchChange(term);
    expect(component.filteredProducts().some(product => product.id === id)).toBe(true);
  });

  it('clears search and preserves the original list', () => {
    fixture.detectChanges();
    component.onSearchChange('credito');
    expect(component.filteredProducts()).toHaveLength(2);
    component.onSearchChange('');
    expect(component.filteredProducts()).toEqual(TEST_PRODUCTS);
  });

  it.each([['5', 5], ['10', 10], ['20', 20]])('shows %s records', (value, count) => {
    service.getProducts.mockReturnValue(of(createTestProducts(25)));
    fixture.detectChanges();
    component.onPageSizeChange(value);
    expect(component.pageSize()).toBe(count);
    expect(component.visibleProducts()).toHaveLength(count);
  });

  it('rejects invalid limits', () => {
    fixture.detectChanges();
    component.onPageSizeChange('10');
    ['100', '-1', 'abc'].forEach(value => component.onPageSizeChange(value));
    expect(component.pageSize()).toBe(10);
  });

  it('filters before pagination', () => {
    service.getProducts.mockReturnValue(of(createTestProducts(25)));
    fixture.detectChanges();
    component.onSearchChange('Producto 25');
    expect(component.visibleProducts()).toHaveLength(1);
    expect(component.visibleProducts()[0].id).toBe('product-25');
  });

  it('shows loading and handles success or error', () => {
    const response = new Subject<typeof TEST_PRODUCTS>();
    service.getProducts.mockReturnValue(response);
    fixture.detectChanges();
    expect(component.isLoading()).toBe(true);

    response.next(TEST_PRODUCTS);
    response.complete();
    expect(component.isLoading()).toBe(false);
    expect(component.products()).toEqual(TEST_PRODUCTS);

    service.getProducts.mockReturnValue(throwError(() => new Error('503')));
    component.loadProducts();
    expect(component.errorMessage()).toBe('No se pudieron cargar los productos. Inténtalo nuevamente.');
  });

  it('renders loading, empty and error states', async () => {
    service.getProducts.mockReturnValue(of([]));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No hay productos financieros disponibles.');

    service.getProducts.mockReturnValue(throwError(() => new Error('503')));
    component.loadProducts();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('updates the DOM from search', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('.search-input')!;
    input.value = 'hipotecario';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.textContent).toContain('Crédito hipotecario');
  });

  it('toggles menus and closes them', () => {
    fixture.detectChanges();
    component.toggleMenu('trj-crd');
    expect(component.activeMenuId()).toBe('trj-crd');
    component.toggleMenu('trj-crd');
    expect(component.activeMenuId()).toBeNull();
    component.toggleMenu('cta-ahr');
    component.closeMenu();
    expect(component.activeMenuId()).toBeNull();
  });

  it('opens and closes the delete dialog', () => {
    fixture.detectChanges();
    const dialog = component['deleteDialog']().nativeElement;
    dialog.showModal = jest.fn();
    dialog.close = jest.fn();

    component.openDeleteModal(TEST_PRODUCTS[0]);
    expect(component.selectedProduct()).toEqual(TEST_PRODUCTS[0]);
    expect(dialog.showModal).toHaveBeenCalled();

    component.closeDeleteModal();
    expect(dialog.close).toHaveBeenCalled();
    expect(component.selectedProduct()).toBeNull();
  });

  it('deletes a product and handles deletion errors', () => {
    fixture.detectChanges();
    component.products.set(TEST_PRODUCTS);

    const dialog = component['deleteDialog']().nativeElement;
    dialog.close = jest.fn();
    dialog.showModal = jest.fn();

    component.openDeleteModal(TEST_PRODUCTS[0]);
    component.confirmDelete();

    expect(service.deleteProduct).toHaveBeenCalledWith('trj-crd');
    expect(component.products()).toHaveLength(2);
    expect(component.successMessage()).toContain('eliminado correctamente');

    service.deleteProduct.mockReturnValue(throwError(() => new Error('error')));
    component.openDeleteModal(TEST_PRODUCTS[1]);
    component.confirmDelete();
    expect(component.deleteError()).toContain('No se pudo eliminar');
  });

  it('ignores invalid cancel and delete states', () => {
    fixture.detectChanges();
    const dialog = component['deleteDialog']().nativeElement;
    dialog.close = jest.fn();
    dialog.showModal = jest.fn();
    const cancelEvent = { preventDefault: jest.fn() } as unknown as Event;
    component.onDeleteDialogCancel(cancelEvent);
    expect(cancelEvent.preventDefault).toHaveBeenCalled();

    component.confirmDelete();
    expect(service.deleteProduct).not.toHaveBeenCalled();
  });
});
