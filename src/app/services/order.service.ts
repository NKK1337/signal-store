import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { OrderQueue } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  getQueue(): Observable<OrderQueue> {
    return this.http.get<OrderQueue>(`${environment.apiUrl}/enterprise/orders/queue`);
  }
}
