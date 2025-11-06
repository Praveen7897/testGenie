import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function DELETE(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const testCaseId = searchParams.get('testCaseId');

    // ✅ Verify JWT token from cookies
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

    const userId = decoded.userId; // ✅ Extracted from JWT

    if (!testCaseId) {
      return NextResponse.json(
        { success: false, error: 'Missing testCaseId' },
        { status: 400 }
      );
    }

    // Find the user's document
    const userDoc = await TestCase.findOne({ userId });
    if (!userDoc) {
      return NextResponse.json({
        success: false,
        error: 'User document not found',
      });
    }

    // If only one test case left and it's the one to delete, remove the entire document
    if (
      userDoc.testCases.length === 1 &&
      userDoc.testCases[0].testCaseId === testCaseId
    ) {
      await TestCase.deleteOne({ userId });
      return NextResponse.json({
        success: true,
        deletedCount: 1,
        message: 'Entire document deleted',
      });
    }

    // Otherwise, just remove the specific test case
    const result = await TestCase.updateOne(
      { userId },
      { $pull: { testCases: { testCaseId } } }
    );

    return NextResponse.json({
      success: true,
      deletedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error('deleteSingleTestcase error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to delete test case' },
      { status: 500 }
    );
  }
}
