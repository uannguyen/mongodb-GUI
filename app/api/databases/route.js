import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';

// GET - List all databases
export async function GET() {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const client = getClient();
    const adminDb = client.db('admin');
    const result = await adminDb.command({ listDatabases: 1 });
    const databases = result.databases.map(db => ({
      name: db.name,
      sizeOnDisk: db.sizeOnDisk,
      empty: db.empty,
    }));
    return NextResponse.json({ databases });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
