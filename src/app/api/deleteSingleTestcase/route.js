import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
// We need to import cookies for the client-side token check, but the provided
// code uses req.cookies.get, which is standard in Next.js App Router handlers.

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

    const decoded = jwt.verify(token, process.env.JWT_SECRET); // Extract query params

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

    // --- Core Logic Change: Find the document that CONTAINS the testCaseId ---
    // Instead of filtering by userId/projectId first, we should find the document
    // that contains this specific testCaseId under the correct user/project context.

    // 1. Determine the exact filter for the parent document
    let findDocFilter = projectId
      ? { projectId, 'testCases.testCaseId': testCaseId }
      : { userId, 'testCases.testCaseId': testCaseId, projectId: null };

    // 2. Find the document
    let doc = await TestCase.findOne(findDocFilter);

    if (!doc) {
      return NextResponse.json(
        { success: false, error: 'Test case not found' }, // Clearer error message
        { status: 404 }
      );
    } // 🧹 Remove the specific test case

    const beforeCount = doc.testCases.length;

    // Ensure all IDs are treated as strings during comparison to handle UUIDs vs timestamps
    doc.testCases = doc.testCases.filter(
      (t) => String(t.testCaseId) !== testCaseId
    );

    if (doc.testCases.length === beforeCount) {
      // This means the document was found, but the internal filter didn't remove anything.
      return NextResponse.json(
        { success: false, error: 'Test case not found in document array' },
        { status: 404 }
      );
    } // 🗑️ If no test cases left, delete the doc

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
