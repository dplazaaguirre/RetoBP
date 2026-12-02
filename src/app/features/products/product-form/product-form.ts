
import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal
} from '@angular/core';

import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AsyncValidatorFn
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  of,
  map,
  catchError,
  switchMap,
  timer,
  finalize
} from 'rxjs';

import { Product } from '../models/product';
import { ProductService } from '../services/product.service';

import { API_CONFIG_TOKEN } from '../../../core/config/api.config';

import {
  getTodayDate,
  addOneYear,
  releaseDateValidator,
  revisionDateValidator
} from '../validators/product.validators';

@Component({
  selector: 'app-product-form',
  imports: [
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './product-form.html',
  styleUrl: './product-form.css'
})
export class ProductForm implements OnInit {

  private readonly fb = inject(FormBuilder).nonNullable;

  private readonly productService =
    inject(ProductService);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);

  readonly isMockMode = inject(API_CONFIG_TOKEN).useMock;

  readonly isEditMode = signal(false);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  readonly today = getTodayDate();

  private originalProduct: Product | null = null;

  readonly productForm = this.fb.group({

    id: this.fb.control('', {
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(10),
        Validators.pattern(/\S/)
      ],
      asyncValidators: [
        this.uniqueIdValidator()
      ]
    }),

    name: ['', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(100),
      Validators.pattern(/\S/)
    ]],

    description: ['', [
      Validators.required,
      Validators.minLength(10),
      Validators.maxLength(200),
      Validators.pattern(/\S/)
    ]],

    logo: ['', [
      Validators.required,
      Validators.pattern(/^(?:https?:\/\/[^\s]+|\/[^\s]+)$/)
    ]],

    date_release: ['', [
      Validators.required,
      releaseDateValidator
    ]],

    date_revision: [{
      value: '',
      disabled: true
    }]

  }, {
    validators: [revisionDateValidator]
  });

  get controls() {
    return this.productForm.controls;
  }

  ngOnInit(): void {

    this.controls.date_release.valueChanges
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(date => {

        this.controls.date_revision.setValue(
          addOneYear(date)
        );
      });

    const id = this.route.snapshot.paramMap.get('id');

    if (id) {

      this.isEditMode.set(true);

      this.controls.id.disable();

      this.loadProduct(id);
    }
  }

  private uniqueIdValidator(): AsyncValidatorFn {

    return control => {

      const id = String(control.value);

      return timer(350).pipe(

        switchMap(() =>
          this.productService.verifyId(id)
        ),

        map(exists =>
          exists ? { idExists: true } : null
        ),

        catchError(() =>
          of({ idVerificationFailed: true })
        )
      );
    };
  }

  private loadProduct(id: string): void {

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.productService.getProductById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() =>
          this.isLoading.set(false)
        )
      )
      .subscribe({

        next: product => {

          this.originalProduct = {
            ...product,
            date_release:
              product.date_release.slice(0, 10),
            date_revision:
              product.date_revision.slice(0, 10)
          };

          this.productForm.patchValue(
            this.originalProduct
          );

          this.productForm.markAsPristine();
          this.productForm.markAsUntouched();
        },

        error: () => {

          this.errorMessage.set(
            'No se pudo obtener el producto.'
          );
        }
      });
  }

  hasError(
    field: keyof Product
  ): boolean {

    const control = this.controls[field];

    return control.invalid &&
      (control.touched || control.dirty);
  }

  getErrorMessage(
    field: keyof Product
  ): string {

    const control = this.controls[field];

    if (control.hasError('required')) {
      return 'Este campo es requerido.';
    }

    if (control.hasError('minlength')) {

      const length =
        control.getError('minlength').requiredLength;

      return `Mínimo ${length} caracteres.`;
    }

    if (control.hasError('maxlength')) {

      const length =
        control.getError('maxlength').requiredLength;

      return `Máximo ${length} caracteres.`;
    }

    if (control.hasError('pattern')) {
      return 'Ingrese un valor válido.';
    }

    if (control.hasError('idExists')) {
      return 'El ID ya existe.';
    }

    if (control.hasError('idVerificationFailed')) {
      return 'No se pudo verificar el ID. Intente nuevamente.';
    }

    if (control.hasError('invalidReleaseDate')) {
      return 'La fecha debe ser igual o posterior a hoy.';
    }

    return 'Campo no válido.';
  }

  retryIdVerification(): void {

    this.controls.id.updateValueAndValidity();
  }

  resetForm(): void {

    this.errorMessage.set('');

    if (this.isEditMode() && this.originalProduct) {

      this.productForm.reset(this.originalProduct);

    } else {

      this.productForm.reset({
        id: '',
        name: '',
        description: '',
        logo: '',
        date_release: '',
        date_revision: ''
      });
    }

    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();
  }

  submitForm(): void {

    if (
      this.isSaving() ||
      this.isLoading() ||
      (this.isEditMode() && !this.originalProduct)
    ) {
      return;
    }

    this.productForm.markAllAsTouched();

    const product: Product =
      this.productForm.getRawValue();

    if (
      this.productForm.invalid ||
      this.productForm.pending ||
      !product.date_revision ||
      product.date_revision !==
        addOneYear(product.date_release)
    ) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const request = this.isEditMode()
      ? this.productService.updateProduct(product)
      : this.productService.createProduct(product);

    request.pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() =>
        this.isSaving.set(false)
      )

    ).subscribe({

      next: () => {

        void this.router.navigate(['/products']);
      },

      error: () => {

        this.errorMessage.set(
          this.isEditMode()
            ? 'No se pudo actualizar el producto.'
            : 'No se pudo registrar el producto.'
        );
      }
    });
  }
}
