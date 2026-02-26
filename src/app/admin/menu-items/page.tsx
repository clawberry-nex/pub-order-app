'use client';

import { useState, useEffect } from 'react';

interface Restaurant {
  id: number;
  name: string;
  email: string;
}

interface MenuItem {
  id: number;
  restaurant_id: number;
  name: string;
  description: string | null;
  price_cents: number;
  restaurant_name?: string;
}

export default function MenuItemsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    restaurantId: '',
    name: '',
    description: '',
    price: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/restaurants').then(res => res.json()),
      fetch('/api/menu-items').then(res => res.json()),
    ]).then(([restaurantsData, menuItemsData]) => {
      setRestaurants(restaurantsData);
      setMenuItems(menuItemsData);
    }).catch(err => console.error('Error:', err))
    .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const priceCents = Math.round(parseFloat(formData.price) * 100);
    if (isNaN(priceCents) || priceCents <= 0) {
      setError('Please enter a valid price');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/menu-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: parseInt(formData.restaurantId),
          name: formData.name,
          description: formData.description || null,
          priceCents,
        }),
      });

      if (!res.ok) throw new Error('Failed to create menu item');

      setFormData({ restaurantId: '', name: '', description: '', price: '' });
      setShowForm(false);
      
      // Refresh menu items
      const updated = await fetch('/api/menu-items').then(res => res.json());
      setMenuItems(updated);
    } catch (err) {
      setError('Failed to create menu item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this menu item?')) return;

    try {
      const res = await fetch(`/api/menu-items?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      
      // Refresh menu items
      const updated = await fetch('/api/menu-items').then(res => res.json());
      setMenuItems(updated);
    } catch (err) {
      alert('Failed to delete menu item');
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  // Group items by restaurant
  const itemsByRestaurant = menuItems.reduce((acc: Record<string, MenuItem[]>, item) => {
    const restaurant = restaurants.find(r => r.id === item.restaurant_id);
    const name = restaurant?.name || `Restaurant ${item.restaurant_id}`;
    if (!acc[name]) acc[name] = [];
    acc[name].push(item);
    return acc;
  }, {});

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Menu Items</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
        >
          {showForm ? 'Cancel' : '+ Add Menu Item'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
          <h2 className="text-lg font-semibold mb-4">Add New Menu Item</h2>
          {error && <p className="text-red-500 mb-4">{error}</p>}
          {restaurants.length === 0 ? (
            <p className="text-yellow-600">Please add a restaurant first!</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant</label>
                <select
                  value={formData.restaurantId}
                  onChange={e => setFormData({ ...formData, restaurantId: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  required
                >
                  <option value="">Select restaurant</option>
                  {restaurants.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="e.g. Bitterballen (8 stuks)"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="e.g. Kruimige bitterballen met江南 mayo"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="e.g. 6.50"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Menu Item'}
              </button>
            </form>
          )}
        </div>
      )}

      {restaurants.length === 0 ? (
        <div className="bg-white p-6 rounded-lg shadow-sm border text-center text-gray-500">
          <p>No restaurants yet.</p>
          <p className="text-sm">Add a restaurant first!</p>
        </div>
      ) : Object.keys(itemsByRestaurant).length === 0 ? (
        <div className="bg-white p-6 rounded-lg shadow-sm border text-center text-gray-500">
          <p>No menu items yet.</p>
          <p className="text-sm">Add some food items to get started!</p>
        </div>
      ) : (
        Object.entries(itemsByRestaurant).map(([restaurantName, items]) => (
          <div key={restaurantName} className="mb-8">
            <h2 className="text-lg font-semibold mb-4 text-blue-600">{restaurantName}</h2>
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">Name</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-500">Description</th>
                    <th className="px-6 py-3 text-right text-sm font-medium text-gray-500">Price</th>
                    <th className="px-6 py-3 text-right text-sm font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map(item => (
                    <tr key={item.id}>
                      <td className="px-6 py-4 font-medium">{item.name}</td>
                      <td className="px-6 py-4 text-gray-600">{item.description || '-'}</td>
                      <td className="px-6 py-4 text-right">€{(item.price_cents / 100).toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
