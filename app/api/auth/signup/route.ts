import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import { hashPassword, generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const { name, email, password, role, location, skills, interests } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email and password are required' },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      );
    }

    const hashedPassword = hashPassword(password);
    
    // Role validate karo - sirf 'user' ya 'admin'
    const validRole = role === 'admin' ? 'admin' : 'user';
    
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: validRole,
      location: location || '',
      skills: skills || [],
      interests: interests || [],
    });

    const token = generateToken(user._id.toString(), user.email, user.role);

    const userObj = user.toObject();
    delete userObj.password;

    return NextResponse.json({
      success: true,
      user: userObj,
      token,
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}