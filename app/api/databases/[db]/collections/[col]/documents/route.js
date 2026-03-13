import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// GET - Query documents with pagination and filter
export async function GET(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const filterStr = searchParams.get('filter') || '{}';

    let filter = {};
    try {
      filter = JSON.parse(filterStr);
    } catch {
      return NextResponse.json({ error: 'Invalid filter JSON' }, { status: 400 });
    }

    const client = getClient();
    const collection = client.db(db).collection(col);
    
    // Default skip is calculated from page and limit, but can be overridden by explicit 'skip' param
    const explicitSkip = searchParams.has('skip') ? parseInt(searchParams.get('skip'), 10) : null;
    const skip = explicitSkip !== null ? explicitSkip : (page - 1) * limit;

    let sortObj = null;
    const sortStr = searchParams.get('sort');
    if (sortStr) {
      try {
        sortObj = JSON.parse(sortStr);
      } catch {
        return NextResponse.json({ error: 'Invalid sort JSON' }, { status: 400 });
      }
    }

    let cursor = collection.find(filter);
    if (sortObj) cursor = cursor.sort(sortObj);
    
    const [documents, totalCount] = await Promise.all([
      cursor.skip(skip).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);

    // Convert ObjectId and dates for JSON serialization
    const serialized = documents.map(doc => serializeDoc(doc));

    return NextResponse.json({
      documents: serialized,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Insert a new document
export async function POST(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col } = await params;
    const body = await request.json();
    const { document } = body;

    if (!document) {
      return NextResponse.json({ error: 'Document is required' }, { status: 400 });
    }

    const client = getClient();
    const collection = client.db(db).collection(col);

    // Parse the document, handle _id if it looks like ObjectId
    const parsed = parseDocForInsert(document);
    const result = await collection.insertOne(parsed);

    return NextResponse.json({
      success: true,
      insertedId: result.insertedId.toString(),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function serializeDoc(doc) {
  const result = {};
  for (const [key, value] of Object.entries(doc)) {
    if (value instanceof ObjectId) {
      result[key] = { $oid: value.toString() };
    } else if (value instanceof Date) {
      result[key] = { $date: value.toISOString() };
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = serializeDoc(value);
    } else if (Array.isArray(value)) {
      result[key] = value.map(item =>
        item && typeof item === 'object' ? serializeDoc(item) : item
      );
    } else {
      result[key] = value;
    }
  }
  return result;
}

function parseDocForInsert(doc) {
  if (typeof doc === 'string') {
    doc = JSON.parse(doc);
  }
  const result = {};
  for (const [key, value] of Object.entries(doc)) {
    if (value && typeof value === 'object' && value.$oid) {
      result[key] = new ObjectId(value.$oid);
    } else if (value && typeof value === 'object' && value.$date) {
      result[key] = new Date(value.$date);
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = parseDocForInsert(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}
