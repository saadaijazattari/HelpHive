import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Request from '@/lib/models/Request';
import User from '@/lib/models/User';
import { verifyToken } from '@/lib/auth';
import { createNotification } from '@/lib/notificationHelper';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const requestData = await Request.findById(id);
    
    if (!requestData) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    return NextResponse.json({ request: requestData });
  } catch (error) {
    console.error('Get request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { status, helpers } = await request.json();
    
    // Get current request to check previous state
    const currentRequest = await Request.findById(id);
    
    const updateData: any = {};
    if (status) updateData.status = status;
    if (helpers) {
      updateData.helpers = helpers;
      updateData.helperCount = helpers.length;
    }

    const requestData = await Request.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!requestData) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    // ✅ SCORE UPDATE LOGIC
    
    // Case 1: New helper offered help (helpers array increased)
    if (helpers && currentRequest && helpers.length > currentRequest.helpers.length) {
  const newHelper = helpers[helpers.length - 1];
  
  // Helper ka trust score +5 (offering help)
  await User.findByIdAndUpdate(newHelper.userId, {
    $inc: { trustScore: 5 }
  });
  
  // 🔔 NOTIFICATION 1: Requester ko bataye ki kisi ne help offer ki
  await createNotification(
    currentRequest.requesterId,
    'offer_help',
    `${newHelper.userName} offered to help`,
    `${newHelper.userName} has offered help on "${currentRequest.title}". Check their suggestion!`,
    id
  );
  
  // 🔔 NOTIFICATION 2: Helper ko confirmation
  await createNotification(
    newHelper.userId,
    'offer_help',
    `You offered help on "${currentRequest.title}"`,
    `Your offer to help on "${currentRequest.title}" has been recorded. Thank you!`,
    id
  );
  
  console.log(`✅ ${newHelper.userName} trust score +5 for offering help`);
}
    
    // Case 2: Request marked as solved (status changed to 'Solved')
    if (status === 'Solved' && currentRequest && currentRequest.status !== 'Solved') {
  // Requester ka trust score +10 aur contributions +1
  await User.findByIdAndUpdate(currentRequest.requesterId, {
    $inc: { trustScore: 10, contributions: 1 }
  });
  
  // 🔔 NOTIFICATION 3: Requester ko bataye ki unka request solve ho gaya
  await createNotification(
    currentRequest.requesterId,
    'request_solved',
    `Request solved: ${currentRequest.title}`,
    `Your request "${currentRequest.title}" has been marked as solved. Great job!`,
    id
  );
  
  // All helpers ka trust score +8 each
  for (const helper of currentRequest.helpers) {
    await User.findByIdAndUpdate(helper.userId, {
      $inc: { trustScore: 8 }
    });
    
    // 🔔 NOTIFICATION 4: Har helper ko bataye ki jis request mein unhone help ki, woh solve ho gayi
    await createNotification(
      helper.userId,
      'request_solved',
      `Request you helped is solved!`,
      `The request "${currentRequest.title}" has been marked as solved. You earned +8 trust points!`,
      id
    );
  }
  
  console.log(`✅ Request solved - Requester +10 trust, +1 contributions`);
  console.log(`✅ ${currentRequest.helpers.length} helpers each +8 trust`);
}

    return NextResponse.json({ request: requestData });
  } catch (error) {
    console.error('Update request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Add this DELETE function after the PUT function

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const requestData = await Request.findById(id);
    
    if (!requestData) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    // Check if user is the requester or admin
    if (requestData.requesterId.toString() !== decoded.userId && decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Request.findByIdAndDelete(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}