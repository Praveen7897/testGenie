import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function DELETE(req) {
  await dbConnect();
  try {
    // ✅ Extract and verify JWT from cookies
    const token = req.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing token' },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid token' },
        { status: 401 }
      );
    }

    const userId = decoded.userId; // ✅ Extract userId from verified token

    // Delete ALL documents for this user
    const result = await TestCase.deleteMany({ userId });

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error('deleteTestcases error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to delete test cases' },
      { status: 500 }
    );
  }
}
