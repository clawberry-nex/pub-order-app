import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold mb-4">Klein Maarfijn</h1>
      <p className="text-xl text-gray-400 mb-8">Order food from your table</p>
      
      <div className="space-y-4 text-center">
        <p className="text-gray-500">Scan the QR code on your table to order</p>
        
        <div className="mt-8">
          <Link
            href="/order?table=1"
            className="inline-block bg-orange-500 hover:bg-orange-600 px-6 py-3 rounded-lg font-semibold"
          >
            Demo: Order Food (Table 1)
          </Link>
        </div>
        
        <div className="mt-12 pt-8 border-t border-gray-800">
          <Link
            href="/admin"
            className="text-gray-500 hover:text-gray-400 text-sm"
          >
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
