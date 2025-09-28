import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';

export async function DELETE(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!userId)
      return NextResponse.json(
        { success: false, error: 'Missing userId' },
        { status: 400 }
      );

    // Delete the whole document for this user
    const result = await TestCase.deleteOne({ userId });

    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: 'Failed to delete test cases' },
      { status: 500 }
    );
  }
}
