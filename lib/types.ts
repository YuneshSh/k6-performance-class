// The shapes of the demo API's JSON responses. TypeScript catches typos like
// `product.prcie` before you start a 30 minute load test.

export interface Product {
  id: number;
  name: string;
  category: 'books' | 'electronics' | 'clothing' | 'home';
  price: number;
  stock: number;
}

export interface ProductPage {
  total: number;
  page: number;
  limit: number;
  products: Product[];
}

export interface LoginResponse {
  token: string;
  username: string;
}

export interface CartItem {
  productId: number;
  quantity: number;
}

export interface Order {
  id: number;
  username: string;
  items: CartItem[];
  total: number;
  status: 'PAID';
  createdAt: string;
}

export interface TestUser {
  username: string;
  password: string;
}
