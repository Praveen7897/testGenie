import User from '@/models/User';
import connectDB from '@/lib/mongoose';

export async function POST(req) {
  await connectDB();
  const { userIds } = await req.json();

  if (!userIds || !userIds.length)
    return new Response(JSON.stringify({}), { status: 200 });

  const users = await User.find({ _id: { $in: userIds } }).select('email');
  const emailsMap = {};
  users.forEach((u) => {
    emailsMap[u._id] = u.email;
  });

  return new Response(JSON.stringify(emailsMap), { status: 200 });
}
