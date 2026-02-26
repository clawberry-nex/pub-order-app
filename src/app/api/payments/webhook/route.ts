import { NextResponse } from 'next/server';
import Mollie from '@mollie/api-client';
import { updateOrderStatus, getOrderByPaymentId, getOrderItems, getRestaurantById } from '@/lib/db';
import { Resend } from 'resend';

function getMollieClient() {
  const apiKey = process.env.MOLLIE_API_KEY;
  if (!apiKey) {
    throw new Error('MOLLIE_API_KEY is not configured');
  }
  return Mollie({ apiKey });
}

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }
  return new Resend(apiKey);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id: paymentId } = body;

    if (!paymentId) {
      return NextResponse.json({ error: 'Payment ID is required' }, { status: 400 });
    }

    // Get payment status from Mollie
    const mollie = getMollieClient();
    const payment = await mollie.payments.get(paymentId);

    if (payment.status !== 'paid') {
      return NextResponse.json({ message: 'Payment not completed' });
    }

    // Get order from database
    const order = await getOrderByPaymentId(paymentId);

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Update order status
    await updateOrderStatus(order.id, 'paid');

    // Get order items with details
    const orderItems = await getOrderItems(order.id);

    // Group items by restaurant
    type RestaurantData = {
      restaurantName: string;
      restaurantEmail: string;
      items: { name: string; quantity: number }[];
    };
    const itemsByRestaurant: Record<number, RestaurantData> = {};

    for (const item of orderItems) {
      if (!itemsByRestaurant[item.restaurant_id]) {
        const restaurant = await getRestaurantById(item.restaurant_id);
        itemsByRestaurant[item.restaurant_id] = {
          restaurantName: restaurant?.name || 'Unknown',
          restaurantEmail: restaurant?.email || '',
          items: []
        };
      }
      itemsByRestaurant[item.restaurant_id].items.push({
        name: item.menu_item_name,
        quantity: item.quantity
      });
    }

    // Send email to each restaurant
    for (const [restaurantId, data] of Object.entries(itemsByRestaurant)) {
      const restaurantEmail = data.restaurantEmail;
      if (!restaurantEmail) continue;

      const itemsList = data.items
        .map(item => `  - ${item.quantity}x ${item.name}`)
        .join('\n');

      const emailHtml = `
        <h2>New Order from Table ${order.table_number}</h2>
        <p><strong>Order #${order.id}</strong></p>
        <h3>Items:</h3>
        <pre>${itemsList}</pre>
        <p>Total: €${(order.total_cents / 100).toFixed(2)}</p>
      `;

      try {
        const resend = getResendClient();
        await resend.emails.send({
          from: 'Orders <orders@yourdomain.com>',
          to: [restaurantEmail],
          subject: `New Order #${order.id} - Table ${order.table_number}`,
          html: emailHtml,
        });
      } catch (emailError) {
        console.error('Error sending email:', emailError);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Failed to process webhook' }, { status: 500 });
  }
}
