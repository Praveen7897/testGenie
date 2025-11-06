import dbConnect from '../../../../lib/mongoose';
import User from '../../../../models/User';
import { createToken, setSessionCookie } from '../../../../lib/auth';

export async function POST(req) {
  try {
    await dbConnect();
    const { email, password } = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Email and password required',
        }),
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return new Response(
        JSON.stringify({ success: false, message: 'User already exists' }),
        { status: 400 }
      );
    }

    const user = await User.create({ email, password });
    const token = createToken(user);
    setSessionCookie(token);

    return new Response(JSON.stringify({ success: true, userId: user._id }), {
      status: 201,
    });
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ success: false, message: 'Signup failed' }),
      { status: 500 }
    );
  }
}
