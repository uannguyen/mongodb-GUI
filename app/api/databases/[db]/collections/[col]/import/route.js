import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';

// POST - Import data into collection
export async function POST(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col } = await params;
    const body = await request.json();
    const { documents, mode = 'insert' } = body;

    if (!documents || !Array.isArray(documents) || documents.length === 0) {
      return NextResponse.json({ error: 'Documents array is required' }, { status: 400 });
    }

    const client = getClient();
    const collection = client.db(db).collection(col);

    let result;
    if (mode === 'insert') {
      // Remove _id fields to let MongoDB generate new ones
      const cleaned = documents.map(doc => {
        const { _id, ...rest } = doc;
        return rest;
      });
      result = await collection.insertMany(cleaned);
      return NextResponse.json({
        success: true,
        insertedCount: result.insertedCount,
      });
    } else if (mode === 'upsert') {
      let upsertedCount = 0;
      let modifiedCount = 0;
      for (const doc of documents) {
        const { _id, ...rest } = doc;
        if (_id) {
          const r = await collection.replaceOne({ _id }, rest, { upsert: true });
          upsertedCount += r.upsertedCount;
          modifiedCount += r.modifiedCount;
        } else {
          await collection.insertOne(rest);
          upsertedCount++;
        }
      }
      return NextResponse.json({
        success: true,
        upsertedCount,
        modifiedCount,
      });
    }

    return NextResponse.json({ error: `Unknown mode: ${mode}` }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
