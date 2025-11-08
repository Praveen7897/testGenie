import dbConnect from '@/lib/mongoose';
import Project from '@/models/Project';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

// ✅ GET — Fetch project details
export async function GET(req, { params }) {
  await dbConnect();
  const { id } = params;

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);
  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const project = await Project.findById(id)
    .populate('members', 'email')
    .lean();
  if (!project)
    return new Response(JSON.stringify({ error: 'Project not found' }), {
      status: 404,
    });

  const isOwner = project.ownerId.toString() === decoded.userId;
  const isMember = project.members.some(
    (m) => m._id.toString() === decoded.userId
  );

  if (!isOwner && !isMember)
    return new Response(JSON.stringify({ error: 'Access denied' }), {
      status: 403,
    });

  return new Response(JSON.stringify(project), { status: 200 });
}

// ✅ PUT — Update project name & description
export async function PUT(req, { params }) {
  await dbConnect();
  const { id } = params;

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);
  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const project = await Project.findById(id);
  if (!project)
    return new Response(JSON.stringify({ error: 'Project not found' }), {
      status: 404,
    });

  if (project.ownerId.toString() !== decoded.userId) {
    return new Response(JSON.stringify({ error: 'Only owner can edit' }), {
      status: 403,
    });
  }

  const { name, description } = await req.json();
  if (name) project.name = name;
  if (description) project.description = description;

  await project.save();
  return new Response(JSON.stringify(project), { status: 200 });
}

// ✅ DELETE — Delete project
export async function DELETE(req, { params }) {
  await dbConnect();
  const { id } = params;

  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);
  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const project = await Project.findById(id);
  if (!project)
    return new Response(JSON.stringify({ error: 'Project not found' }), {
      status: 404,
    });

  if (project.ownerId.toString() !== decoded.userId) {
    return new Response(JSON.stringify({ error: 'Only owner can delete' }), {
      status: 403,
    });
  }

  await project.deleteOne();
  return new Response(JSON.stringify({ success: true }), { status: 200 });
}
