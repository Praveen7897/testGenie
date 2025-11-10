import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function DELETE(req) {
  await dbConnect();

  try {
    // 🔒 Verify JWT
    const token = req.cookies.get('token')?.value;
    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing token' },
        { status: 401 }
      );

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

    // ✅ Extract query params
    const { searchParams } = new URL(req.url);
    const testCaseId = searchParams.get('testCaseId');
    const projectId = searchParams.get('projectId');

    if (!testCaseId)
      return NextResponse.json(
        { success: false, error: 'Missing testCaseId' },
        { status: 400 }
      );

    let doc;
    if (projectId) {
      doc = await TestCase.findOne({ projectId });
    } else {
      doc = await TestCase.findOne({ userId });
    }

    if (!doc)
      return NextResponse.json(
        { success: false, error: 'No matching test case document found' },
        { status: 404 }
      );

    // Remove test case from array
    const originalLength = doc.testCases.length;
    doc.testCases = doc.testCases.filter((tc) => tc.testCaseId !== testCaseId);

    if (doc.testCases.length === 0) {
      // Delete the document if no testCases left
      await TestCase.deleteOne({ _id: doc._id });
    } else {
      await doc.save();
    }

    const deleted = originalLength - doc.testCases.length;
    return NextResponse.json({ success: true, deletedCount: deleted });
  } catch (err) {
    console.error('deleteSingleTestcase error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to delete test case' },
      { status: 500 }
    );
  }
}
