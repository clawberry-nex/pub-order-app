import { NextResponse } from 'next/server';
import { getMenuItems, getMenuItemsByRestaurant, createMenuItem, deleteMenuItem } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const restaurantId = searchParams.get('restaurantId');

    const menuItems = restaurantId 
      ? await getMenuItemsByRestaurant(parseInt(restaurantId))
      : await getMenuItems();
    
    return NextResponse.json(menuItems);
  } catch (error) {
    console.error('Error fetching menu items:', error);
    return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { restaurantId, name, description, priceCents } = body;

    if (!restaurantId || !name || priceCents === undefined) {
      return NextResponse.json({ error: 'Restaurant ID, name, and price are required' }, { status: 400 });
    }

    const menuItem = await createMenuItem(restaurantId, name, description || null, priceCents);
    return NextResponse.json(menuItem, { status: 201 });
  } catch (error) {
    console.error('Error creating menu item:', error);
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Menu item ID is required' }, { status: 400 });
    }

    await deleteMenuItem(parseInt(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting menu item:', error);
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 });
  }
}
