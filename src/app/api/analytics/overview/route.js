import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  try {
    await dbConnect();

    const token = req.cookies.get('token')?.value;
    if (!token)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    jwt.verify(token, process.env.JWT_SECRET); // just verify, not using decoded

    const url = new URL(req.url);
    const projectId = url.searchParams.get('projectId');

    const filter = {};
    if (projectId) filter.projectId = projectId;

    const cases = await TestCase.find(filter);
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
      totalCases,
      totalFlows,
      avgSteps,
      aiGenerated,
      manualCases,
    });
  } catch (err) {
    console.error('Overview API Error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch overview' },
      { status: 500 }
    );
  }
}
