import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  try {
    await dbConnect();

    // ✅ Extract and verify JWT from correct cookie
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

    // ✅ Optional: filter by userId if you want per-user analytics
    // const userId = decoded.id;
    // const cases = await TestCase.find({ userId });

    // ✅ Fetch all test cases
    const cases = await TestCase.find();
    const allTestCases = cases.flatMap((c) => c.testCases || []);

    const totalCases = allTestCases.length;
    const totalFlows = new Set(
      allTestCases.map((tc) => tc.flowName).filter(Boolean)
    ).size;

    const avgSteps =
      totalCases > 0
        ? allTestCases.reduce((sum, t) => sum + (t.steps?.length || 0), 0) /
          totalCases
        : 0;

    const aiGenerated = allTestCases.filter((tc) => tc.source === 'ai').length;
    const manualCases = allTestCases.filter(
      (tc) => tc.source === 'manual'
    ).length;

    return NextResponse.json({
      success: true,
      totalCases,
      totalFlows,
      avgSteps,
      aiGenerated,
      manualCases,
    });
  } catch (err) {
    console.error('Overview API Error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch overview' },
      { status: 500 }
    );
  }
}
