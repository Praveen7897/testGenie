import dbConnect from '../../../lib/mongoose';
import User from '../../../models/User';

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { email, password } = req.body;
    await dbConnect();
    const existing = await User.findOne({ email });
    if (existing) return res.json({ success: false, message: 'User exists' });
    const newUser = new User({ email, password });
    await newUser.save();
    return res.json({ success: true, userId: newUser._id });
  }
  res.status(405).end();
}
