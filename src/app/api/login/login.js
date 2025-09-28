import dbConnect from '../../../lib/mongoose';
import User from '../../../models/User';

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { email, password } = req.body;
    await dbConnect();
    const user = await User.findOne({ email, password });
    if (!user)
      return res.json({ success: false, message: 'Invalid credentials' });
    return res.json({ success: true, userId: user._id });
  }
  res.status(405).end();
}
