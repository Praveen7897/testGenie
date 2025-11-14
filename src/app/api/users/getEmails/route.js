import User from '@/models/User';
import connectDB from '@/lib/mongoose';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(req) {
  await connectDB();

  // 🔐 Get current logged-in user ID from token
  const token = cookies().get('token')?.value;
  let currentUserId = null;

  if (token) {
    try {
      const decoded = verifyToken(token);
      currentUserId = decoded.userId;
    } catch (err) {
      console.error('Invalid token:', err);
    }
  }

  const { userIds } = await req.json();

  let users;

  if (userIds && userIds.length > 0) {
    // ✅ Case 1: specific user IDs (used by analytics)
    users = await User.find({ _id: { $in: userIds } }).select('email');
  } else {
    // ✅ Case 2: get all users except the current logged-in one (for dropdown)
    const query = currentUserId ? { _id: { $ne: currentUserId } } : {};
    users = await User.find(query).select('email');
  }

  const emailsMap = {};
  users.forEach((u) => {
    emailsMap[u._id] = u.email;
  });

  return new Response(JSON.stringify(emailsMap), { status: 200 });
}
