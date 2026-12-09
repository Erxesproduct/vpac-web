export interface ShopInfo {
  id: number | null;
  name: string;
  logo: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
  currency: string;
  currencySymbol: string;
  paymentRule: string;
  deliveryRule: string;
  socials: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
}

export interface Category {
  id: number;
  name: string;
  count: number;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  stock: number;
  featured: boolean;
  categoryIds: number[];
  images: string[];
  shortDescription: string;
}

export interface CatalogData {
  shop: ShopInfo;
  categories: Category[];
  products: Product[];
  totalCount: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
