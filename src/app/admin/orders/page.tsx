'use client';

import { useState, useEffect } from 'react';

interface OrderItem {
  id: number;
  menu_item_name: string;
  restaurant_name: string;
  quantity: number;
  price_cents_at_time: number;
}

interface Order {
  id: number;
  table_number: string;
  status: string;
  total_cents: number;
  created_at: string;
  items: OrderItem[];
}

const statusOptions = [
  'pending',
  'paid',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = () => {
    fetch('/api/orders')
      .then(res => res.json())
      .then(async (ordersData: Order[]) => {
        // Fetch items for each order
        const ordersWithItems = await Promise.all(
          ordersData.map(async (order) => {
            const itemsRes = await fetch(`/api/orders/${order.id}`);
            const orderData = await itemsRes.json();
            return orderData;
          })
        );
        setOrders(ordersWithItems);
      })
      .catch(err => console.error('Error:', err))
      .finally(() => setLoading(false));
  };

  const updateStatus = async (orderId: number, status: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update');
      fetchOrders();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    pending_payment: 'bg-yellow-100 text-yellow-800',
    paid: 'bg-green-100 text-green-800',
    preparing: 'bg-blue-100 text-blue-800',
    ready: 'bg-purple-100 text-purple-800',
    delivered: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <button
          onClick={fetchOrders}
          className="text-blue-600 hover:text-blue-800"
        >
          ↻ Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-6 rounded-lg shadow-sm border text-center text-gray-500">
          No orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="bg-white rounded-lg shadow-sm border p-4">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-lg">Order #{order.id}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status] || 'bg-gray-100'}`}>
                      {order.status}
                    </span>
                  </div>
                  <p className="text-gray-600">
                    Table {order.table_number} • {new Date(order.created_at).toLocaleString('nl-NL')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg">€{(order.total_cents / 100).toFixed(2)}</p>
                </div>
              </div>

              <div className="border-t pt-3">
                <h4 className="text-sm font-medium text-gray-500 mb-2">Items:</h4>
                <div className="space-y-1">
                  {order.items?.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.quantity}x {item.menu_item_name}
                        <span className="text-gray-400 ml-1">({item.restaurant_name})</span>
                      </span>
                      <span>€{((item.price_cents_at_time * item.quantity) / 100).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t mt-4 pt-3">
                <label className="text-sm font-medium text-gray-500 mr-2">Update Status:</label>
                <select
                  value={order.status}
                  onChange={e => updateStatus(order.id, e.target.value)}
                  className="border rounded px-2 py-1 text-sm"
                >
                  {statusOptions.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
