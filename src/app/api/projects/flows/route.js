import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import TestCase from '../../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  try {
    await dbConnect();

    const token = req.cookies.get('token')?.value;
    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    // Build query
    const query = projectId
      ? { projectId } // flows under project
      : { userId: decoded.userId, projectId: null }; // flows for independent/no project

    // Fetch distinct flow names
    const flows = await TestCase.distinct('testCases.flowName', query);

    return NextResponse.json({ success: true, flows });
  } catch (err) {
    console.error('Flows API GET Error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch flows' },
      { status: 500 }
    );
  }
}
