import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// POST - Execute a raw query
export async function POST(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col } = await params;
    const body = await request.json();
    const { 
      type = 'find', 
      query = {}, 
      options = {}, 
      sort = null, 
      limit = null, 
      explain = false,
      projection = null 
    } = body;

    const client = getClient();
    const collection = client.db(db).collection(col);

    let result;
    const resolvedLimit = limit || 50;

    switch (type) {
      case 'find': {
        let cursor = collection.find(query, { projection });
        if (sort) cursor = cursor.sort(sort);
        if (resolvedLimit > 0) cursor = cursor.limit(resolvedLimit);
        
        if (explain) {
          result = await cursor.explain(typeof explain === 'string' ? explain : 'queryPlanner');
        } else {
          result = await cursor.toArray();
        }
        break;
      }
      case 'aggregate': {
        const pipeline = Array.isArray(query) ? query : [query];
        if (explain) {
            // mongodb node driver aggregate explain is slightly different but we can try command
            result = await client.db(db).command({
                explain: { aggregate: col, pipeline, cursor: {} },
                verbosity: typeof explain === 'string' ? explain : 'queryPlanner'
            });
        } else {
            result = await collection.aggregate(pipeline).toArray();
        }
        break;
      }
      case 'count':
        result = await collection.countDocuments(query);
        break;
      case 'distinct':
        result = await collection.distinct(options.field || '_id', query);
        break;
      default:
        return NextResponse.json({ error: `Unknown query type: ${type}` }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      result: serializeResult(result),
      count: Array.isArray(result) ? result.length : 1,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function serializeResult(data) {
  if (data === null || data === undefined) return data;
  if (typeof data !== 'object') return data;
  if (data instanceof ObjectId) return { $oid: data.toString() };
  if (data instanceof Date) return { $date: data.toISOString() };
  if (Array.isArray(data)) return data.map(item => serializeResult(item));
  const result = {};
  for (const [key, value] of Object.entries(data)) {
    result[key] = serializeResult(value);
  }
  return result;
}
