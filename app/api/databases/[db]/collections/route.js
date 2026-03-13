import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';

// GET - List collections in a database
export async function GET(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db } = await params;
    const client = getClient();
    const database = client.db(db);
    const collections = await database.listCollections().toArray();
    const result = collections.map(col => ({
      name: col.name,
      type: col.type,
    }));
    return NextResponse.json({ collections: result });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
