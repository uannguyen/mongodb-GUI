import { NextResponse } from 'next/server';
import { getClient, isConnected } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// GET - Export collection data
export async function GET(request, { params }) {
  if (!isConnected()) {
    return NextResponse.json({ error: 'Not connected to MongoDB' }, { status: 400 });
  }
  try {
    const { db, col } = await params;
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json';
    const filterStr = searchParams.get('filter') || '{}';

    let filter = {};
    try {
      filter = JSON.parse(filterStr);
    } catch {
      return NextResponse.json({ error: 'Invalid filter JSON' }, { status: 400 });
    }

    const client = getClient();
    const collection = client.db(db).collection(col);
    const documents = await collection.find(filter).toArray();
    const serialized = documents.map(doc => serializeDoc(doc));

    if (format === 'csv') {
      const csv = jsonToCsv(serialized);
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${col}.csv"`,
        },
      });
    }

    // Default JSON
    const jsonStr = JSON.stringify(serialized, null, 2);
    return new Response(jsonStr, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${col}.json"`,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function serializeDoc(doc) {
  const result = {};
  for (const [key, value] of Object.entries(doc)) {
    if (value instanceof ObjectId) {
      result[key] = value.toString();
    } else if (value instanceof Date) {
      result[key] = value.toISOString();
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

function jsonToCsv(data) {
  if (!data.length) return '';
  
  // Flatten nested objects for CSV
  const flatData = data.map(doc => flattenObject(doc));
  const headers = [...new Set(flatData.flatMap(obj => Object.keys(obj)))];
  
  const rows = flatData.map(obj =>
    headers.map(header => {
      const val = obj[header];
      if (val === undefined || val === null) return '';
      const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
      // Escape quotes and wrap in quotes if contains comma
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

function flattenObject(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value, newKey));
    } else {
      result[newKey] = value;
    }
  }
  return result;
}
