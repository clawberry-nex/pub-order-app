import Link from 'next/link';

export default function AdminPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      <div className="grid md:grid-cols-3 gap-6">
        <Link
          href="/admin/restaurants"
          className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition"
        >
          <h2 className="text-lg font-semibold mb-2">🏪 Restaurants</h2>
          <p className="text-gray-600">Manage restaurants and their emails</p>
        </Link>
        <Link
          href="/admin/menu-items"
          className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition"
        >
          <h2 className="text-lg font-semibold mb-2">🍕 Menu Items</h2>
          <p className="text-gray-600">Add and manage food items per restaurant</p>
        </Link>
        <Link
          href="/admin/orders"
          className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition"
        >
          <h2 className="text-lg font-semibold mb-2">📋 Orders</h2>
          <p className="text-gray-600">View and manage customer orders</p>
        </Link>
      </div>
    </div>
  );
}
