import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import { ProductForm } from './product-form';
import { ProductService } from '../services/product.service';
import { TEST_PRODUCTS } from '../testing/product.fixture';

describe('ProductForm', () => {
  let component: ProductForm;
  let fixture: ComponentFixture<ProductForm>;
  let service: {
    verifyId: jest.Mock;
    getProductById: jest.Mock;
    createProduct: jest.Mock;
    updateProduct: jest.Mock;
  };
  let routeParams: { id: string | null };

  beforeEach(async () => {
    routeParams = { id: null };
    service = {
      verifyId: jest.fn().mockReturnValue(of(false)),
      getProductById: jest.fn().mockReturnValue(of(TEST_PRODUCTS[0])),
      createProduct: jest.fn().mockReturnValue(of(undefined)),
      updateProduct: jest.fn().mockReturnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [ProductForm],
      providers: [
        provideRouter([
          { path: 'products', component: ProductForm },
          { path: 'products/edit/:id', component: ProductForm }
        ]),
        { provide: ProductService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => routeParams.id } } } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductForm);
    component = fixture.componentInstance;
  });

  it('creates in new mode and validates required fields', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.isEditMode()).toBe(false);
    component.productForm.markAllAsTouched();
    expect(component.productForm.invalid).toBe(true);
  });

  it('validates lengths and image routes or URLs', () => {
    fixture.detectChanges();
    component.controls.name.setValue('abc');
    component.controls.description.setValue('short');
    component.controls.logo.setValue('texto sin ruta');

    expect(component.controls.name.hasError('minlength')).toBe(true);
    expect(component.controls.description.hasError('minlength')).toBe(true);
    expect(component.controls.logo.hasError('pattern')).toBe(true);

    component.controls.logo.setValue('/images/gold.svg');
    expect(component.controls.logo.valid).toBe(true);
    component.controls.logo.setValue('https://example.com/logo.png');
    expect(component.controls.logo.valid).toBe(true);
  });

  it('updates revision date one year after release', () => {
    fixture.detectChanges();
    component.controls.date_release.setValue('2026-12-02');
    expect(component.controls.date_revision.value).toBe('2027-12-02');
  });

  it('loads and disables id in edit mode', () => {
    routeParams.id = 'trj-crd';
    fixture.detectChanges();
    component.ngOnInit();

    expect(component.isEditMode()).toBe(true);
    expect(component.controls.id.disabled).toBe(true);
    expect(service.getProductById).toHaveBeenCalledWith('trj-crd');
  });

  it('handles product load error', () => {
    routeParams.id = 'missing';
    service.getProductById.mockReturnValue(throwError(() => new Error('missing')));
    fixture.detectChanges();
    component.ngOnInit();
    expect(component.errorMessage()).toBe('No se pudo obtener el producto.');
  });

  it('returns field error messages', () => {
    fixture.detectChanges();
    component.controls.name.markAsTouched();
    component.controls.name.setValue('');
    expect(component.getErrorMessage('name')).toBe('Este campo es requerido.');

    component.controls.name.setValue('abc');
    expect(component.getErrorMessage('name')).toBe('Mínimo 5 caracteres.');

    component.controls.description.setValue('x'.repeat(201));
    expect(component.getErrorMessage('description')).toBe('Máximo 200 caracteres.');

    component.controls.logo.setValue('invalid');
    expect(component.getErrorMessage('logo')).toBe('Ingrese un valor válido.');
  });

  it('runs the unique id async validator', async () => {
    fixture.detectChanges();
    const control = new FormControl('trj-crd');
    const validator = component['uniqueIdValidator']();

    await expect(firstValueFrom(validator(control)!)).resolves.toBeNull();
    expect(service.verifyId).toHaveBeenCalledWith('trj-crd');
  });

  it('retries id verification and resets new/edit forms', () => {
    fixture.detectChanges();
    component.retryIdVerification();
    expect(component.controls.id.status).not.toBe('DISABLED');

    component.resetForm();
    expect(component.controls.id.value).toBe('');

    routeParams.id = 'trj-crd';
    component.ngOnInit();
    component.resetForm();
    expect(component.errorMessage()).toBe('');
  });

  it('does not submit invalid or incomplete forms', () => {
    fixture.detectChanges();
    component.submitForm();
    expect(service.createProduct).not.toHaveBeenCalled();
  });

  it('submits valid new products', () => {
    fixture.detectChanges();
    service.createProduct.mockReturnValue(of(undefined));

    component.productForm.setValue({
      id: 'tst-crd',
      name: 'Tarjeta prueba',
      description: 'Descripción válida para prueba',
      logo: '/images/gold.svg',
      date_release: '2026-12-02',
      date_revision: '2027-12-02'
    });
    component.controls.id.clearAsyncValidators();
    component.controls.id.updateValueAndValidity();

    component.submitForm();
    expect(service.createProduct).toHaveBeenCalled();
  });

  it('submits valid edits and handles create/update errors', () => {
    fixture.detectChanges();
    routeParams.id = 'trj-crd';
    component.isEditMode.set(true);
    component['originalProduct'] = TEST_PRODUCTS[0];

    component.productForm.setValue({
      id: 'trj-crd',
      name: 'Tarjeta actualizada',
      description: 'Descripción actualizada válida',
      logo: 'https://example.com/card.png',
      date_release: '2026-12-02',
      date_revision: '2027-12-02'
    });
    component.controls.id.clearAsyncValidators();
    component.controls.id.updateValueAndValidity();

    component.submitForm();
    expect(service.updateProduct).toHaveBeenCalled();

    service.updateProduct.mockReturnValue(throwError(() => new Error('error')));
    component.submitForm();
    expect(component.errorMessage()).toBe('No se pudo actualizar el producto.');
  });
});
