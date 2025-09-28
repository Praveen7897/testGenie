import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';

export async function GET(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!userId)
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });

    const doc = await TestCase.findOne({ userId });
    return NextResponse.json({ testCases: doc?.testCases || [] });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Failed to fetch test cases' },
      { status: 500 }
    );
  }
}
