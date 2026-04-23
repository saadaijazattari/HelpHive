import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import Request from '@/lib/models/Request';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const totalUsers = await User.countDocuments();
    const totalRequests = await Request.countDocuments();
    const solvedRequests = await Request.countDocuments({ status: 'Solved' });
    const openRequests = await Request.countDocuments({ status: 'Open' });
    const totalHelpers = await User.countDocuments({ contributions: { $gt: 0 } });
    
    // Requests per category
    const categoryStats = await Request.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Users joined last 7 days
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    const newUsersLastWeek = await User.countDocuments({ createdAt: { $gte: lastWeek } });
    
    // Requests last 7 days
    const requestsLastWeek = await Request.countDocuments({ createdAt: { $gte: lastWeek } });

    return NextResponse.json({
      totalUsers,
      totalRequests,
      solvedRequests,
      openRequests,
      totalHelpers,
      categoryStats,
      newUsersLastWeek,
      requestsLastWeek,
      solvedPercentage: totalRequests > 0 ? (solvedRequests / totalRequests * 100).toFixed(1) : 0
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}