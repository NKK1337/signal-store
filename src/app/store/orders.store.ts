import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, exhaustMap, pipe, switchMap, tap, timer } from 'rxjs';
import { toErrorMessage } from '../core/http-error';
import { KitchenOrder } from '../models/order.model';
import { OrderService } from '../services/order.service';

interface OrdersState {
  orders: KitchenOrder[];
  clockOffset: number;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

const initialState: OrdersState = {
  orders: [],
  clockOffset: 0,
  loading: false,
  error: null,
  lastUpdated: null,
};

export const OrdersStore = signalStore(
  withState(initialState),
  withComputed(({ orders }) => ({
    sortedOrders: computed(() =>
      [...orders()].sort((a, b) => Date.parse(a.slaDeadline) - Date.parse(b.slaDeadline)),
    ),
    total: computed(() => orders().length),
  })),
  withMethods((store, api = inject(OrderService)) => {
    const fetchQueue = () =>
      api.getQueue().pipe(
        tap((queue) =>
          patchState(store, {
            orders: queue.orders,
            clockOffset: Date.parse(queue.serverTime) - Date.now(),
            loading: false,
            error: null,
            lastUpdated: Date.now(),
          }),
        ),
        catchError((e) => {
          patchState(store, { loading: false, error: toErrorMessage(e) });
          return EMPTY;
        }),
      );

    return {
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: store.orders().length === 0, error: null })),
          exhaustMap(() => fetchQueue()),
        ),
      ),

      watch: rxMethod<number>(
        pipe(
          switchMap((intervalMs) => timer(0, intervalMs)),
          tap(() => patchState(store, { loading: store.orders().length === 0 })),
          exhaustMap(() => fetchQueue()),
        ),
      ),
    };
  }),
);
