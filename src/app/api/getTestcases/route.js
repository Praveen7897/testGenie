import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

export async function GET(req) {
  await dbConnect();

  try {
    const token = cookies().get('token')?.value;
    if (!token)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid token' },
        { status: 401 }
      );
    }

    const userId = decoded.id || decoded.userId;
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    const docs = projectId
      ? await TestCase.find({ projectId })
      : await TestCase.find({ userId });

    const allTestCases = docs.reduce(
      (acc, doc) => acc.concat(doc.testCases || []),
      []
    );

    return NextResponse.json({ testCases: allTestCases });
  } catch (err) {
    console.error('getTestcases error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch test cases' },
      { status: 500 }
    );
  }
}
