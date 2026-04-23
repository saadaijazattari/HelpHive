import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Request from '@/lib/models/Request';
import User from '@/lib/models/User';
import { verifyToken } from '@/lib/auth';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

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

    // Fetch data from database
    const allRequests = await Request.find().sort({ createdAt: -1 }).limit(100);
    const allUsers = await User.find({ role: { $ne: 'admin' } });

    // Calculate basic stats
    const totalRequests = allRequests.length;
    const openRequests = allRequests.filter(r => r.status === 'Open').length;
    const solvedRequests = allRequests.filter(r => r.status === 'Solved').length;
    const totalHelpers = allUsers.length;
    const avgTrustScore = allUsers.reduce((sum, u) => sum + u.trustScore, 0) / totalHelpers || 0;

    // Category distribution
    const categoryCount: Record<string, number> = {};
    allRequests.forEach(req => {
      categoryCount[req.category] = (categoryCount[req.category] || 0) + 1;
    });
    
    let trendingCategory = 'Web Development';
    let maxCount = 0;
    for (const [cat, count] of Object.entries(categoryCount)) {
      if (count > maxCount) {
        maxCount = count;
        trendingCategory = cat;
      }
    }

    // Urgency distribution
    const highUrgencyCount = allRequests.filter(r => r.urgency === 'High' && r.status === 'Open').length;
    const mediumUrgencyCount = allRequests.filter(r => r.urgency === 'Medium' && r.status === 'Open').length;
    const lowUrgencyCount = allRequests.filter(r => r.urgency === 'Low' && r.status === 'Open').length;

    // Top helpers
    const topHelpers = [...allUsers]
      .sort((a, b) => b.contributions - a.contributions)
      .slice(0, 5)
      .map(u => ({ name: u.name, contributions: u.contributions, trustScore: u.trustScore }));

    // Generate AI recommendations
    const prompt = `
      Analyze this community platform data and provide 3-4 helpful recommendations.
      
      Platform Stats:
      - Total Requests: ${totalRequests}
      - Open Requests: ${openRequests}
      - Solved Requests: ${solvedRequests}
      - Active Helpers: ${totalHelpers}
      - Average Trust Score: ${Math.round(avgTrustScore)}%
      - Trending Category: ${trendingCategory}
      - High Urgency Requests: ${highUrgencyCount}
      
      Return ONLY a JSON array with 3-4 recommendations. Each recommendation should have:
      - "title": short title
      - "description": what to do
      - "priority": "High", "Medium", or "Low"
      
      Example: {"title":"Help Needed","description":"There are ${highUrgencyCount} high urgency requests waiting","priority":"High"}
    `;

    let aiRecommendations = [];
    try {
      const response = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 500,
      });
      
      const text = response.choices[0]?.message?.content?.trim() || '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        aiRecommendations = JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      console.error('AI recommendations error:', error);
      aiRecommendations = [
        { title: 'Help Needed', description: `${highUrgencyCount} high urgency requests waiting for help`, priority: 'High' },
        { title: 'Community Growth', description: `${totalHelpers} active helpers in the community`, priority: 'Medium' },
        { title: 'Trending Topic', description: `${trendingCategory} is the most requested category`, priority: 'Low' },
      ];
    }

    // Get urgent requests (for recommendations list)
    const urgentRequests = allRequests
      .filter(r => r.status === 'Open')
      .sort((a, b) => {
        const urgencyOrder: { [key: string]: number } = { High: 3, Medium: 2, Low: 1 };
return urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
      })
      .slice(0, 4);

    return NextResponse.json({
      success: true,
      stats: {
        totalRequests,
        openRequests,
        solvedRequests,
        totalHelpers,
        avgTrustScore: Math.round(avgTrustScore),
        trendingCategory,
        highUrgencyCount,
        mediumUrgencyCount,
        lowUrgencyCount,
      },
      topHelpers,
      aiRecommendations,
      urgentRequests,
    });
  } catch (error) {
    console.error('AI insights error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}