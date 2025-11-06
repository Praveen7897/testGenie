import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function PATCH(req) {
  try {
    await dbConnect();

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

    const userId = decoded.userId; // ✅ Extracted from token

    const { testCaseId, updatedTestCase } = await req.json();
    if (!testCaseId || !updatedTestCase) {
      return NextResponse.json(
        { success: false, error: 'Missing data' },
        { status: 400 }
      );
    }

    // ✅ Update only editable fields for the specific user's test case
    const result = await TestCase.updateOne(
      { userId, 'testCases.testCaseId': testCaseId },
      {
        $set: {
          'testCases.$.title': updatedTestCase.title,
          'testCases.$.steps': updatedTestCase.steps,
          'testCases.$.expected': updatedTestCase.expected,
          'testCases.$.flowName': updatedTestCase.flowName || '',
        },
      }
    );

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error('Error updating test case:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update test case' },
      { status: 500 }
    );
  }
}
