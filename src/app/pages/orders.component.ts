import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { KitchenOrder } from '../models/order.model';
import { AuthStore } from '../store/auth.store';
import { OrdersStore } from '../store/orders.store';

const POLL_MS = 10_000;

@Component({
  selector: 'app-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe],
  providers: [OrdersStore],
  template: `
    <main class="page">
      <header class="head">
        <div>
          <h1>სამზარეულოს რიგი</h1>
          <p class="muted">
            {{ auth.email() }} · აქტიური შეკვეთა: {{ store.total() }}
            @if (store.lastUpdated(); as t) {
              · განახლდა {{ t | date: 'HH:mm:ss' }}
            }
          </p>
        </div>
        <div class="actions">
          <button class="ghost" (click)="store.load()">განახლება</button>
          <button class="ghost" (click)="auth.logout()">გასვლა</button>
        </div>
      </header>

      @if (store.error(); as err) {
        <div class="banner" role="alert">
          <span>{{ err }}</span>
          <span class="spacer"></span>
          <button (click)="store.load()">თავიდან ცდა</button>
        </div>
      }

      @if (store.loading()) {
        <div class="state"><span class="spinner"></span> იტვირთება...</div>
      } @else if (store.total() === 0 && !store.error()) {
        <div class="state">აქტიური შეკვეთები არ არის</div>
      } @else {
        <section class="grid">
          @for (o of store.sortedOrders(); track o.id) {
            <article class="order" [class.late]="remaining(o) < 0">
              <div class="top">
                <span class="id">#{{ o.id.slice(0, 8) }}</span>
                <span class="badge" [class]="'badge ' + o.status.toLowerCase()">{{ o.status }}</span>
              </div>
              <div class="name">{{ o.customerName }}</div>
              <div class="meta">
                <span>პოზიცია: {{ o.itemCount }}</span>
                <span>{{ o.total | number: '1.2-2' }}</span>
              </div>
              <div class="meta">
                <span>შეკვეთა: {{ o.createdAt | date: 'HH:mm:ss' }}</span>
                <span>მიმტანი: {{ o.assignedWaiter ?? '—' }}</span>
              </div>
              <div class="timer" [class.late]="remaining(o) < 0">
                {{ remaining(o) < 0 ? 'ვადაგადაცილება' : 'დარჩა' }}
                <strong>{{ format(remaining(o)) }}</strong>
              </div>
            </article>
          }
        </section>
      }
    </main>
  `,
  styles: `
    .page { max-width: 1000px; margin: 0 auto; padding: 32px 16px 64px; display: grid; gap: 20px; }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    h1 { margin: 0; font-size: 28px; }
    .muted { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
    .actions { display: flex; gap: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
    .order { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; display: grid; gap: 8px; }
    .order.late { border-color: #ef4444; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .id { font-family: ui-monospace, monospace; color: var(--muted); }
    .name { font-weight: 600; font-size: 17px; }
    .meta { display: flex; justify-content: space-between; font-size: 13px; color: var(--muted); }
    .badge { padding: 2px 10px; border-radius: 999px; font-size: 12px; background: #6b728022; color: var(--muted); }
    .badge.pending { background: #f59e0b22; color: #b45309; }
    .badge.preparing { background: #3b82f622; color: #1d4ed8; }
    .badge.ready { background: #10b98122; color: #047857; }
    .timer { margin-top: 4px; padding: 8px 12px; border-radius: 8px; background: #10b98114; display: flex; justify-content: space-between; font-size: 13px; }
    .timer strong { font-family: ui-monospace, monospace; font-size: 16px; }
    .timer.late { background: #ef444418; color: #b91c1c; }
    .state { padding: 48px 0; text-align: center; color: var(--muted); }
    .spinner { display: inline-block; width: 16px; height: 16px; border: 2px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; vertical-align: -3px; margin-right: 8px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .banner { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-radius: 10px; background: #ef444418; color: #b91c1c; border: 1px solid #ef444455; }
    .spacer { flex: 1; }
  `,
})
export class OrdersComponent implements OnInit {
  readonly auth = inject(AuthStore);
  readonly store = inject(OrdersStore);

  private readonly now = signal(Date.now());

  constructor() {
    const id = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  ngOnInit() {
    this.store.watch(POLL_MS);
  }

  remaining(order: KitchenOrder): number {
    return Date.parse(order.slaDeadline) - (this.now() + this.store.clockOffset());
  }

  format(ms: number): string {
    const abs = Math.abs(ms);
    const m = Math.floor(abs / 60_000);
    const s = Math.floor((abs % 60_000) / 1000);
    return `${ms < 0 ? '-' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
}
