import { NextResponse } from 'next/server';
import Mollie from '@mollie/api-client';
import { createOrder, addOrderItem, updateOrderStatus } from '@/lib/db';

function getMollieClient() {
  const apiKey = process.env.MOLLIE_API_KEY;
  if (!apiKey) {
    throw new Error('MOLLIE_API_KEY is not configured');
  }
  return Mollie({ apiKey });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tableNumber, items, locale = 'nl_NL' } = body;

    if (!tableNumber || !items || items.length === 0) {
      return NextResponse.json({ error: 'Table number and items are required' }, { status: 400 });
    }

    // Calculate total
    let totalCents = 0;
    for (const item of items) {
      totalCents += item.priceCents * item.quantity;
    }

    // Create order in database
    const order = await createOrder(tableNumber, totalCents);

    // Add order items
    for (const item of items) {
      await addOrderItem(
        order.id,
        item.menuItemId,
        item.quantity,
        item.priceCents,
        item.restaurantId
      );
    }

    // Create Mollie payment
    const mollie = getMollieClient();
    const payment = await mollie.payments.create({
      amount: {
        value: (totalCents / 100).toFixed(2),
        currency: 'EUR',
      },
      description: `Order #${order.id} - Table ${tableNumber}`,
      redirectUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/order/${order.id}?status=paid`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/order/${order.id}?status=cancelled`,
      webhookUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/webhook`,
      locale,
      metadata: {
        orderId: order.id.toString(),
      },
    });

    // Update order with payment ID
    await updateOrderStatus(order.id, 'pending_payment');

    const checkoutUrl = payment._links?.checkout?.href;
    if (!checkoutUrl) {
      throw new Error('Failed to get payment URL');
    }

    return NextResponse.json({
      orderId: order.id,
      paymentUrl: checkoutUrl,
      paymentId: payment.id,
    });
  } catch (error) {
    console.error('Error creating payment:', error);
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 });
  }
}
