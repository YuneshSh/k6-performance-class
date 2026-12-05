// Lesson 09: custom metrics. Measure what the business cares about.
//
//   k6 run lessons/09-tags-groups-metrics/custom-metrics.ts
//
// Four metric types (from k6/metrics):
//   Counter  adds up:              orders placed, bytes uploaded
//   Gauge    keeps the last value: cart size, queue length the server reports
//   Rate     % of true values:     checkout success rate
//   Trend    statistics (p95 ...): time of a business step, server-reported wait
import { Counter, Gauge, Rate, Trend } from 'k6/metrics';
import http from 'k6/http';
import { sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { addToCart, checkout, login } from '../../lib/api.ts';
import { randomIntBetween } from '../../lib/helpers.ts';

const ordersPlaced = new Counter('orders_placed');
const revenue = new Counter('revenue_usd');
const checkoutSuccess = new Rate('checkout_success');
const checkoutTime = new Trend('checkout_time', true);       // true = it is a time (shown in ms)
const reportQueueWait = new Trend('report_queue_wait', true);
const lastCartSize = new Gauge('last_cart_size');

export const options: Options = {
  vus: 5,
  duration: '20s',
  thresholds: {
    checkout_success: ['rate>0.9'],            // business goal: 90%+ of checkouts work
    checkout_time: ['p(95)<800'],              // login + cart + pay, end to end
    orders_placed: ['count>10'],               // the test really placed orders
  },
};

export default function (): void {
  const started = Date.now();
  const token = login(`user${randomIntBetween(1, 100)}`);
  const items = randomIntBetween(1, 3);
  for (let i = 0; i < items; i++) addToCart(token, randomIntBetween(1, 24));
  lastCartSize.add(items);

  const order = checkout(token);
  checkoutTime.add(Date.now() - started);
  checkoutSuccess.add(order !== null);
  if (order) {
    ordersPlaced.add(1);
    revenue.add(order.total, { category: 'all' });  // you can tag custom samples too
  }

  // a value the SERVER reports: how long the report waited for a free "DB connection"
  const report = http.get(`${BASE_URL}/api/reports/sales`, { tags: { name: 'GET /api/reports/sales' } });
  reportQueueWait.add(report.json('waitedMs') as number);

  sleep(1);
}
