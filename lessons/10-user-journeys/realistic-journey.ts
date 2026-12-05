// Lesson 10: realistic user journeys with think time.
//
//   k6 run lessons/10-user-journeys/realistic-journey.ts
//   THINK_TIME=0 k6 run lessons/10-user-journeys/realistic-journey.ts   (see the difference)
//
// A real user reads, scrolls and types between clicks. Without think time,
// each VU fires requests back to back: 20 VUs behave like hundreds of users,
// and your "20 user" result means nothing. Compare http_reqs/s in both runs.
//
// Build journeys from production data: which pages, in which order, how often
// (analytics, access logs), and how long users pause (session recordings).
import { group } from 'k6';
import type { Options } from 'k6/options';
import { addToCart, checkout, getProduct, listProducts, login, productsFrom, search } from '../../lib/api.ts';
import { randomIntBetween, randomItem, thinkTime } from '../../lib/helpers.ts';

export const options: Options = {
  stages: [
    { duration: '5s', target: 20 },
    { duration: '25s', target: 20 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<400'],
    'group_duration{group:::01 landing}': ['p(95)<300'],
  },
};

export default function (): void {
  // Weighted choice: 60% browse only, 30% search, 10% buy (from "analytics")
  const roll = Math.random();

  const products = group('01 landing', () => productsFrom(listProducts()));
  thinkTime(2, 5);                                  // reading the home page

  if (roll < 0.6) {
    group('02 view products', () => {
      for (let i = 0; i < randomIntBetween(1, 3); i++) {
        getProduct(randomItem(products).id);
        thinkTime(3, 8);                            // reading a product page
      }
    });
    return;
  }

  if (roll < 0.9) {
    group('02 search', () => {
      search(randomItem(['book', 'mug', 'usb']));
      thinkTime(2, 4);
      getProduct(randomItem(products).id);
    });
    thinkTime(3, 6);
    return;
  }

  group('02 buy', () => {
    const token = login(`user${randomIntBetween(1, 100)}`);
    thinkTime(1, 2);
    addToCart(token, randomItem(products).id);
    thinkTime(2, 4);                                // deciding
    checkout(token);
  });
  thinkTime(2, 4);
}
