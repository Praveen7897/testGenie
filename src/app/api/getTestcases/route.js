import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  await dbConnect();

  try {
    // ✅ Extract and verify JWT from the correct cookie name
    const token = req.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing token' },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid token' },
        { status: 401 }
      );
    }

    const userId = decoded.id; // ✅ use "id" (based on how you created the token)

    // Fetch the user's test cases
    const doc = await TestCase.findOne({ userId });
    return NextResponse.json({ testCases: doc?.testCases || [] });
  } catch (err) {
    console.error('getTestcases error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch test cases' },
      { status: 500 }
    );
  }
}
