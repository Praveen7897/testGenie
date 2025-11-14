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

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Extract query params
    const { searchParams } = new URL(req.url);
    const testCaseId = searchParams.get('testCaseId');
    const projectId = searchParams.get('projectId');
    const userId = searchParams.get('userId') || decoded.userId;

    if (!testCaseId) {
      return NextResponse.json(
        { success: false, error: 'Missing testCaseId' },
        { status: 400 }
      );
    }

    // 🧩 Build initial filter
    let filter = projectId ? { projectId } : { userId };

    // 🔍 Try finding by projectId or userId first
    let doc = await TestCase.findOne(filter);

    // 🔄 Fallback: find by testCaseId directly (for rare cases)
    if (!doc) {
      doc = await TestCase.findOne({ 'testCases.testCaseId': testCaseId });
    }

    if (!doc) {
      return NextResponse.json(
        { success: false, error: 'No matching document found' },
        { status: 404 }
      );
    }

    // 🧹 Remove the specific test case
    const beforeCount = doc.testCases.length;
    doc.testCases = doc.testCases.filter((t) => t.testCaseId !== testCaseId);

    if (doc.testCases.length === beforeCount) {
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );
    }

    // 🗑️ If no test cases left, delete the doc
    if (doc.testCases.length === 0) {
      await TestCase.deleteOne({ _id: doc._id });
    } else {
      await doc.save();
    }

    return NextResponse.json(
      { success: true, message: 'Test case deleted successfully' },
      { status: 200 }
    );
  } catch (err) {
    console.error('❌ Delete single testcase error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to delete test case' },
      { status: 500 }
    );
  }
}
