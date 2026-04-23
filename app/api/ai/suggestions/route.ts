import { NextRequest, NextResponse } from 'next/server';
import { detectCategory, detectUrgency, generateTags, rewriteDescription } from '@/lib/groqService'; // ← CHANGE HERE
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { title, description, action } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description required' }, { status: 400 });
    }

    let result: any = {};

    switch (action) {
      case 'all':
        const [category, urgency, tags, rewrite] = await Promise.all([
          detectCategory(title, description),
          detectUrgency(title, description),
          generateTags(title, description),
          rewriteDescription(title, description)
        ]);
        result = { category, urgency, tags, rewrite };
        break;
      
      case 'category':
        result = { category: await detectCategory(title, description) };
        break;
      
      case 'urgency':
        result = { urgency: await detectUrgency(title, description) };
        break;
      
      case 'tags':
        result = { tags: await generateTags(title, description) };
        break;
      
      case 'rewrite':
        result = { rewrite: await rewriteDescription(title, description) };
        break;
      
      default:
        result = { error: 'Invalid action' };
    }

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('AI suggestions error:', error);
    return NextResponse.json(
      { error: 'AI service temporarily unavailable' },
      { status: 500 }
    );
  }
}