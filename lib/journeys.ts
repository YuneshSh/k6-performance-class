// User journeys: what one virtual user does in one iteration.
// Test types (lesson 05) and scenarios (lesson 06) reuse the same journeys
// and only change HOW MANY users run them and for HOW LONG.
import { group } from 'k6';
import { addToCart, checkout, getProduct, listProducts, login, productsFrom, search } from './api.ts';
import { randomIntBetween, randomItem, thinkTime } from './helpers.ts';

const SEARCH_TERMS = ['book', 'usb', 'mug', 'shirt', 'lamp', 'keyboard'] as const;

/** A visitor who only looks around: the most common kind of traffic. */
export function browse(): void {
  group('browse', () => {
    const products = productsFrom(listProducts());
    thinkTime(1, 2);
    getProduct(randomItem(products).id);
    thinkTime(1, 2);
    search(randomItem(SEARCH_TERMS));
    thinkTime(1, 2);
  });
}

/** A buyer: logs in, adds one to three products and checks out. */
export function buy(username = `user${randomIntBetween(1, 100)}`): void {
  group('buy', () => {
    const token = login(username);
    const products = productsFrom(listProducts());
    thinkTime(1, 2);
    const count = randomIntBetween(1, 3);
    for (let i = 0; i < count; i++) {
      addToCart(token, randomItem(products).id);
      thinkTime(0.5, 1);
    }
    checkout(token);
    thinkTime(1, 2);
  });
}

/** The default mix: 80 percent browse, 20 percent buy. */
export function shopperMix(): void {
  if (Math.random() < 0.8) browse();
  else buy();
}
