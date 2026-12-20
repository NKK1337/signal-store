export interface KitchenOrder {
  id: string;
  status: string;
  customerName: string;
  itemCount: number;
  total: number;
  createdAt: string;
  slaDeadline: string;
  assignedWaiter: string | null;
}

export interface OrderQueue {
  serverTime: string;
  orders: KitchenOrder[];
}
