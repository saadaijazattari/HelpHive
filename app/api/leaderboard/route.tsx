import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // ✅ REMOVE admin filter - SABKO DIKHAO
    const allUsers = await User.find()  // <- { role: { $ne: 'admin' } } HATAO
      .select('name email role trustScore contributions badges skills location');

    // Calculate combined score for each user
    // Formula: Combined Score = Trust Score + (Contributions × 5)
    const usersWithCombinedScore = allUsers.map(user => {
      const combinedScore = user.trustScore + (user.contributions * 5);
      return {
        ...user.toObject(),
        combinedScore
      };
    });

    // Sort by combined score (highest first)
    const sortedUsers = usersWithCombinedScore.sort((a, b) => b.combinedScore - a.combinedScore);

    // Top 10 helpers
    const topHelpers = sortedUsers.slice(0, 10);

    // Current user rank
    const currentUserIndex = sortedUsers.findIndex(u => u._id.toString() === decoded.userId);
    const currentUserRank = currentUserIndex !== -1 ? currentUserIndex + 1 : null;

    // Current user data with combined score
    const currentUser = await User.findById(decoded.userId).select('-password');
    const currentUserCombined = currentUser ? currentUser.trustScore + (currentUser.contributions * 5) : 0;

    // Total stats
    const totalHelpers = allUsers.length;
    const totalContributions = allUsers.reduce((sum, u) => sum + u.contributions, 0);
    const avgTrustScore = allUsers.reduce((sum, u) => sum + u.trustScore, 0) / totalHelpers || 0;

    return NextResponse.json({ 
      topHelpers,
      currentUserRank,
      totalHelpers,
      totalContributions,
      avgTrustScore: Math.round(avgTrustScore),
      currentUser: currentUser ? {
        name: currentUser.name,
        role: currentUser.role,
        trustScore: currentUser.trustScore,
        contributions: currentUser.contributions,
        combinedScore: currentUserCombined,
        badges: currentUser.badges,
        skills: currentUser.skills,
        location: currentUser.location
      } : null
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}