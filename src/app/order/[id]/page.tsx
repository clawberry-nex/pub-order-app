'use client';

import { useState, useEffect, use } from 'react';
import { useSearchParams } from 'next/navigation';

interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  price_cents_at_time: number;
  restaurant_id: number;
  menu_item_name: string;
  restaurant_name: string;
}

interface Order {
  id: number;
  table_number: string;
  status: string;
  total_cents: number;
  created_at: string;
  items: OrderItem[];
}

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  pending_payment: 'Waiting for Payment',
  paid: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready for Pickup',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500',
  pending_payment: 'bg-yellow-500',
  paid: 'bg-green-500',
  preparing: 'bg-blue-500',
  ready: 'bg-purple-500',
  delivered: 'bg-gray-500',
  cancelled: 'bg-red-500',
};

export default function OrderStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const externalStatus = searchParams.get('status');
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = () => {
      fetch(`/api/orders/${id}`)
        .then(res => {
          if (!res.ok) throw new Error('Order not found');
          return res.json();
        })
        .then(data => {
          setOrder(data);
          setLoading(false);
        })
        .catch(err => {
          setError(err.message);
          setLoading(false);
        });
    };

    fetchOrder();
    const interval = setInterval(fetchOrder, 10000); // Poll every 10 seconds

    return () => clearInterval(interval);
  }, [id]);

  // Handle external status from payment redirect
  useEffect(() => {
    if (externalStatus === 'paid') {
      // Payment was successful, order should be updated via webhook
      // Just show the order status page
    } else if (externalStatus === 'cancelled') {
      setError('Payment was cancelled. Please try again.');
    }
  }, [externalStatus]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Order not found'}</p>
          <a href="/order" className="text-orange-400 hover:underline">
            ← Back to menu
          </a>
        </div>
      </div>
    );
  }

  const statusColor = statusColors[order.status] || 'bg-gray-500';

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-md mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">Klein Maarfijn</h1>
          <p className="text-gray-400">Table {order.table_number}</p>
        </div>

        {/* Order Status */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-400">Order #{order.id}</span>
            <span className="text-gray-400">{new Date(order.created_at).toLocaleTimeString('nl-NL')}</span>
          </div>
          
          <div className={`${statusColor} rounded-lg p-4 text-center mb-4`}>
            <span className="text-xl font-bold">
              {statusLabels[order.status] || order.status}
            </span>
          </div>

          {order.status === 'pending_payment' && (
            <p className="text-yellow-400 text-sm text-center">
              Complete your payment to confirm the order
            </p>
          )}
        </div>

        {/* Order Items */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Your Order</h2>
          <div className="space-y-3">
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between">
                <div>
                  <span className="font-medium">{item.menu_item_name}</span>
                  <span className="text-gray-400 ml-2">x{item.quantity}</span>
                  <span className="text-gray-500 text-sm ml-2">({item.restaurant_name})</span>
                </div>
                <span>€{((item.price_cents_at_time * item.quantity) / 100).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-700 mt-4 pt-4 flex justify-between">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-orange-400">€{(order.total_cents / 100).toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="text-center">
          <a
            href="/order"
            className="inline-block bg-orange-500 hover:bg-orange-600 px-6 py-3 rounded-lg font-medium"
          >
            Order More
          </a>
        </div>
      </div>
    </div>
  );
}
