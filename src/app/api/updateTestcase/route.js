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

    const userId = decoded.userId;

    const { testCaseId, updatedTestCase, projectId } = await req.json();
    if (!testCaseId || !updatedTestCase) {
      return NextResponse.json(
        { success: false, error: 'Missing data' },
        { status: 400 }
      );
    }

    // ✅ Build query based on projectId or userId
    const query = projectId
      ? { projectId, 'testCases.testCaseId': testCaseId }
      : { userId, 'testCases.testCaseId': testCaseId };

    // ✅ Update only editable fields
    const result = await TestCase.updateOne(query, {
      $set: {
        'testCases.$.title': updatedTestCase.title,
        'testCases.$.steps': updatedTestCase.steps,
        'testCases.$.expected': updatedTestCase.expected,
        'testCases.$.flowName': updatedTestCase.flowName || '',
        'testCases.$.updatedAt': new Date(),
      },
    });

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
