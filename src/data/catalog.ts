import rawCatalog from './catalog.json';
import type { CatalogData, Product } from '../types';

export const catalog = rawCatalog as CatalogData;

export function getEffectivePrice(product: Product): number {
  return product.salePrice && product.salePrice < product.price
    ? product.salePrice
    : product.price;
}

export function formatMnt(amount: number): string {
  return `${amount.toLocaleString('en-US')}₮`;
}
