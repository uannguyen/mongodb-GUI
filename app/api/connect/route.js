import { NextResponse } from 'next/server';
import { connectToMongoDB, disconnectFromMongoDB, isConnected, getConnectionString } from '@/lib/mongodb';

// POST - Connect to MongoDB
export async function POST(request) {
  try {
    const { uri } = await request.json();
    if (!uri) {
      return NextResponse.json({ error: 'Connection URI is required' }, { status: 400 });
    }
    await connectToMongoDB(uri);
    return NextResponse.json({ success: true, message: 'Connected successfully' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Disconnect
export async function DELETE() {
  try {
    await disconnectFromMongoDB();
    return NextResponse.json({ success: true, message: 'Disconnected' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET - Connection status
export async function GET() {
  return NextResponse.json({
    connected: isConnected(),
    uri: getConnectionString(),
  });
}
