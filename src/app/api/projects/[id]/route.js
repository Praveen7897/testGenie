import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Project from '@/models/Project';
import TestCase from '@/models/testcase';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

// ---------------- GET ----------------
export async function GET(req, { params }) {
  await dbConnect();

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const project = await Project.findById(params.id).populate(
    'members',
    'email'
  );

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const isOwner = String(project.ownerId) === String(decoded.userId);
  const isMember = project.members
    .map((m) => String(m._id))
    .includes(decoded.userId);

  if (!isOwner && !isMember) {
    return NextResponse.json(
      { error: "You don't have access to this project" },
      { status: 403 }
    );
  }

  return NextResponse.json(project);
}

// ---------------- PUT ----------------
export async function PUT(req, { params }) {
  await dbConnect();

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const project = await Project.findById(params.id);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  if (String(project.ownerId) !== String(decoded.userId)) {
    return NextResponse.json({ error: 'Only owner can edit' }, { status: 403 });
  }

  const { name, description } = await req.json();

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;

  await project.save();

  return NextResponse.json(project);
}

// ---------------- DELETE ----------------
export async function DELETE(req, { params }) {
  await dbConnect();

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const project = await Project.findById(params.id);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  if (String(project.ownerId) !== String(decoded.userId)) {
    return NextResponse.json(
      { error: 'Only owner can delete' },
      { status: 403 }
    );
  }

  // 🔥 Prevent deletion if linked test cases exist
  const linkedTest = await TestCase.findOne({ projectId: params.id });

  if (linkedTest) {
    return NextResponse.json(
      { error: 'Project has linked test cases. Please delete them first.' },
      { status: 400 }
    );
  }

  await project.deleteOne();

  return NextResponse.json({ success: true });
}
