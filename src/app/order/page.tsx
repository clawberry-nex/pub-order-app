'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

interface MenuItem {
  id: number;
  restaurant_id: number;
  name: string;
  description: string | null;
  price_cents: number;
  restaurant_name?: string;
}

interface CartItem extends MenuItem {
  quantity: number;
}

function OrderPageContent() {
  const searchParams = useSearchParams();
  const tableNumber = searchParams.get('table') || '1';
  
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/menu-items')
      .then(res => res.json())
      .then(data => {
        // Group by restaurant
        const grouped = data.reduce((acc: MenuItem[], item: MenuItem) => {
          return [...acc, { ...item, restaurant_name: item.name }];
        }, []);
        setMenuItems(data);
      })
      .catch(err => console.error('Error fetching menu:', err))
      .finally(() => setLoading(false));
  }, []);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId: number) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(i => i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i);
      }
      return prev.filter(i => i.id !== itemId);
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);

  const handleOrder = async () => {
    if (cart.length === 0) return;
    
    setOrdering(true);
    setError(null);

    try {
      const items = cart.map(item => ({
        menuItemId: item.id,
        restaurantId: item.restaurant_id,
        priceCents: item.price_cents,
        quantity: item.quantity,
      }));

      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          items,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create order');
      }

      // Redirect to Mollie payment
      window.location.href = data.paymentUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
      setOrdering(false);
    }
  };

  // Group menu items by restaurant
  const itemsByRestaurant = menuItems.reduce((acc: Record<string, MenuItem[]>, item) => {
    const restaurant = item.restaurant_name || `Restaurant ${item.restaurant_id}`;
    if (!acc[restaurant]) acc[restaurant] = [];
    acc[restaurant].push(item);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold">Klein Maarfijn</h1>
            <p className="text-gray-400 text-sm">Table {tableNumber}</p>
          </div>
          <button
            onClick={() => document.getElementById('cart')?.scrollIntoView({ behavior: 'smooth' })}
            className="bg-orange-500 hover:bg-orange-600 px-4 py-2 rounded-lg font-medium relative"
          >
            🛒 Cart
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 pb-32">
        {menuItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400">No menu items available yet.</p>
            <p className="text-gray-500 text-sm mt-2">Ask staff for assistance.</p>
          </div>
        ) : (
          Object.entries(itemsByRestaurant).map(([restaurant, items]) => (
            <div key={restaurant} className="mb-8">
              <h2 className="text-lg font-semibold mb-4 text-orange-400">{restaurant}</h2>
              <div className="space-y-3">
                {items.map(item => (
                  <div
                    key={item.id}
                    className="bg-gray-800 rounded-lg p-4 flex justify-between items-center"
                  >
                    <div className="flex-1">
                      <h3 className="font-medium">{item.name}</h3>
                      {item.description && (
                        <p className="text-gray-400 text-sm">{item.description}</p>
                      )}
                      <p className="text-orange-400 font-semibold mt-1">
                        €{(item.price_cents / 100).toFixed(2)}
                      </p>
                    </div>
                    <button
                      onClick={() => addToCart(item)}
                      className="bg-orange-500 hover:bg-orange-600 px-3 py-2 rounded-lg text-lg ml-2"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </main>

      {/* Cart */}
      {cart.length > 0 && (
        <div id="cart" className="fixed bottom-0 left-0 right-0 bg-gray-800 border-t border-gray-700 p-4">
          <div className="max-w-md mx-auto">
            <div className="max-h-40 overflow-y-auto mb-4">
              {cart.map(item => (
                <div key={item.id} className="flex justify-between items-center py-2">
                  <div className="flex-1">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-gray-400 ml-2">x{item.quantity}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-orange-400">€{((item.price_cents * item.quantity) / 100).toFixed(2)}</span>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-gray-400 hover:text-red-400"
                    >
                      −
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg font-semibold">Total</span>
              <span className="text-xl font-bold text-orange-400">€{(cartTotal / 100).toFixed(2)}</span>
            </div>
            {error && (
              <div className="bg-red-500/20 text-red-400 p-3 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}
            <button
              onClick={handleOrder}
              disabled={ordering}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-600 py-3 rounded-lg font-semibold text-lg"
            >
              {ordering ? 'Processing...' : 'Pay with iDEAL →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    }>
      <OrderPageContent />
    </Suspense>
  );
}
