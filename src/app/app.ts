
import { Component } from '@angular/core';

import { Header } from './shared/components/header/header';
import { ProductList } from './features/products/product-list/product-list';

@Component({
  selector: 'app-root',
  imports: [Header, ProductList],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {}
