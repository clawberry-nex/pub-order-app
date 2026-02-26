/* eslint-disable @typescript-eslint/no-explicit-any */
import { sql as pgSql } from '@vercel/postgres';

export const sql = pgSql;

// Types
export interface Restaurant {
  id: number;
  name: string;
  email: string;
  created_at: Date;
}

export interface MenuItem {
  id: number;
  restaurant_id: number;
  name: string;
  description: string | null;
  price_cents: number;
  created_at: Date;
}

export interface Order {
  id: number;
  table_number: string;
  status: string;
  total_cents: number;
  mollie_payment_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  price_cents_at_time: number;
  restaurant_id: number;
}

// Helper functions - using any extensively to avoid typing issues
export async function getRestaurants(): Promise<Restaurant[]> {
  const result: any = await sql`SELECT * FROM restaurants ORDER BY name`;
  return result.rows as Restaurant[];
}

export async function getRestaurantById(id: number): Promise<Restaurant | null> {
  const result: any = await sql`SELECT * FROM restaurants WHERE id = ${id}`;
  return result.rows[0] as Restaurant || null;
}

export async function createRestaurant(name: string, email: string): Promise<Restaurant> {
  const result: any = await sql`INSERT INTO restaurants (name, email) VALUES (${name}, ${email}) RETURNING *`;
  return result.rows[0] as Restaurant;
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const result: any = await sql`SELECT * FROM menu_items ORDER BY restaurant_id, name`;
  return result.rows as MenuItem[];
}

export async function getMenuItemsByRestaurant(restaurantId: number): Promise<MenuItem[]> {
  const result: any = await sql`SELECT * FROM menu_items WHERE restaurant_id = ${restaurantId} ORDER BY name`;
  return result.rows as MenuItem[];
}

export async function createMenuItem(
  restaurantId: number,
  name: string,
  description: string | null,
  priceCents: number
): Promise<MenuItem> {
  const result: any = await sql`INSERT INTO menu_items (restaurant_id, name, description, price_cents) VALUES (${restaurantId}, ${name}, ${description}, ${priceCents}) RETURNING *`;
  return result.rows[0] as MenuItem;
}

export async function deleteMenuItem(id: number): Promise<void> {
  await sql`DELETE FROM menu_items WHERE id = ${id}`;
}

export async function getMenuItemById(id: number): Promise<MenuItem | null> {
  const result: any = await sql`SELECT * FROM menu_items WHERE id = ${id}`;
  return result.rows[0] as MenuItem || null;
}

export async function deleteRestaurant(id: number): Promise<void> {
  await sql`DELETE FROM restaurants WHERE id = ${id}`;
}

export async function createOrder(
  tableNumber: string,
  totalCents: number,
  molliePaymentId: string | null = null
): Promise<Order> {
  const status = molliePaymentId ? 'pending_payment' : 'pending';
  const result: any = await sql`INSERT INTO orders (table_number, total_cents, mollie_payment_id, status) VALUES (${tableNumber}, ${totalCents}, ${molliePaymentId}, ${status}) RETURNING *`;
  return result.rows[0] as Order;
}

export async function getOrderById(id: number): Promise<Order | null> {
  const result: any = await sql`SELECT * FROM orders WHERE id = ${id}`;
  return result.rows[0] as Order || null;
}

export async function getOrderByPaymentId(paymentId: string): Promise<Order | null> {
  const result: any = await sql`SELECT * FROM orders WHERE mollie_payment_id = ${paymentId}`;
  return result.rows[0] as Order || null;
}

export async function updateOrderStatus(id: number, status: string): Promise<Order> {
  const result: any = await sql`UPDATE orders SET status = ${status}, updated_at = CURRENT_TIMESTAMP WHERE id = ${id} RETURNING *`;
  return result.rows[0] as Order;
}

export async function addOrderItem(
  orderId: number,
  menuItemId: number,
  quantity: number,
  priceCents: number,
  restaurantId: number
): Promise<OrderItem> {
  const result: any = await sql`INSERT INTO order_items (order_id, menu_item_id, quantity, price_cents_at_time, restaurant_id) VALUES (${orderId}, ${menuItemId}, ${quantity}, ${priceCents}, ${restaurantId}) RETURNING *`;
  return result.rows[0] as OrderItem;
}

export interface OrderItemWithDetails extends OrderItem {
  menu_item_name: string;
  restaurant_name: string;
}

export async function getOrderItems(orderId: number): Promise<OrderItemWithDetails[]> {
  const result: any = await sql`SELECT oi.*, mi.name as menu_item_name, r.name as restaurant_name FROM order_items oi JOIN menu_items mi ON oi.menu_item_id = mi.id JOIN restaurants r ON oi.restaurant_id = r.id WHERE oi.order_id = ${orderId}`;
  return result.rows as OrderItemWithDetails[];
}

export async function getOrders(): Promise<Order[]> {
  const result: any = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
  return result.rows as Order[];
}
