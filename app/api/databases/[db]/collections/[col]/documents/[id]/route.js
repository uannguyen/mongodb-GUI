import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// PUT - Update a document
export async function PUT(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col, id } = await params;
    const body = await request.json();
    const { document } = body;

    if (!document) {
      return NextResponse.json({ error: 'Document is required' }, { status: 400 });
    }

    const client = getClient();
    const collection = client.db(db).collection(col);

    // Parse the document
    let parsed = typeof document === 'string' ? JSON.parse(document) : document;

    // Remove _id from update payload
    delete parsed._id;

    // Reconstruct ObjectId fields
    parsed = reconstructSpecialTypes(parsed);

    // Build the filter
    let filter;
    try {
      filter = { _id: new ObjectId(id) };
    } catch {
      filter = { _id: id };
    }

    const result = await collection.replaceOne(filter, parsed);

    return NextResponse.json({
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Delete a document
export async function DELETE(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col, id } = await params;
    const client = getClient();
    const collection = client.db(db).collection(col);

    let filter;
    try {
      filter = { _id: new ObjectId(id) };
    } catch {
      filter = { _id: id };
    }

    const result = await collection.deleteOne(filter);

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function reconstructSpecialTypes(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => reconstructSpecialTypes(item));
  }
  if (obj.$oid) {
    return new ObjectId(obj.$oid);
  }
  if (obj.$date) {
    return new Date(obj.$date);
  }
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[key] = reconstructSpecialTypes(value);
  }
  return result;
}
