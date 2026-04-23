import { connectDB } from './mongodb';
import Notification from './models/Notification';
import User from './models/User';

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
  relatedId?: string
) {
  try {
    await connectDB();
    
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedId,
    });
    
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
  }
}

// Notification templates
export const NotificationTemplates = {
  offerHelp: (helperName: string, requestTitle: string) => ({
    title: `${helperName} offered to help`,
    message: `${helperName} has offered help on "${requestTitle}". Check their suggestion!`,
  }),
  
  requestSolved: (requesterName: string, requestTitle: string) => ({
    title: `Request solved: ${requestTitle}`,
    message: `${requesterName} has marked "${requestTitle}" as solved. Great job!`,
  }),
  
  helperOnRequestSolved: (requestTitle: string) => ({
    title: `Request you helped is solved!`,
    message: `The request "${requestTitle}" has been marked as solved. You earned +8 trust points!`,
  }),
  
  trustScoreIncreased: (newScore: number, changeAmount: number) => ({
    title: `Trust Score Increased!`,
    message: `Your trust score increased by ${changeAmount} points to ${newScore}%. Keep helping!`,
  }),
  
  badgeEarned: (badgeName: string) => ({
    title: `New Badge Earned! 🏆`,
    message: `Congratulations! You've earned the "${badgeName}" badge.`,
  }),
  
  requestCreated: (requestTitle: string) => ({
    title: `Request Created`,
    message: `Your request "${requestTitle}" is now live in the community feed.`,
  }),
};