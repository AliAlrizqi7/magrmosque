import { fetchAllEvents, fetchPublicEvents, updateEvent } from "@/services/eventsService";
import { createNotificationForUser } from "@/services/notificationsService";
import { db } from "@/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";

/**
 * Service for managing event notifications
 * Handles targeted notifications based on user preferences, interests, and past attendance
 */

// Send notification to a single user
async function sendNotificationToUser(userId, notificationData) {
  try {
    await createNotificationForUser(userId, {
      type: notificationData.type || "event",
      message: notificationData.content_en || notificationData.title_en || "Event update",
      linkTo: notificationData.link || null,
    });
  } catch (error) {
    console.error(`Error sending notification to user ${userId}:`, error);
  }
}

// Get users subscribed to a specific event category
export async function getUsersForCategory(category) {
  try {
    const snapshot = await getDocs(collection(db, "users"));
    return snapshot.docs
      .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
      .filter(user => {
        const subscriptions = user.event_category_subscriptions || [];
        const notifPrefs = user.notification_preferences || {};
        return subscriptions.includes(category) && notifPrefs.events !== false;
      });
  } catch (error) {
    console.error("Error fetching users for category:", error);
    return [];
  }
}

// Get users who attended similar events in the past
export async function getUsersWithSimilarAttendance(category) {
  try {
    const events = await fetchPublicEvents(100);
    const filteredEvents = events.filter(event => event.category === category);
    const userIds = new Set();
    
    filteredEvents.forEach(event => {
      if (event.rsvp_list && Array.isArray(event.rsvp_list)) {
        event.rsvp_list.forEach(rsvp => {
          userIds.add(rsvp.user_id);
        });
      }
    });

    const allUsersSnap = await getDocs(collection(db, "users"));
    return allUsersSnap.docs
      .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
      .filter(user => {
        const notifPrefs = user.notification_preferences || {};
        return userIds.has(user.id) && notifPrefs.events !== false;
      });
  } catch (error) {
    console.error("Error fetching users with similar attendance:", error);
    return [];
  }
}

// Send targeted notification for a new event
export async function sendNewEventNotification(event, options = {}) {
  const {
    targetCategorySubscribers = true,
    targetPastAttendees = false,
    targetSpecificUsers = []
  } = options;

  let targetUsers = new Set();

  // Get category subscribers
  if (targetCategorySubscribers) {
    const categoryUsers = await getUsersForCategory(event.category);
    categoryUsers.forEach(user => targetUsers.add(user.id));
  }

  // Get past attendees of similar events
  if (targetPastAttendees) {
    const pastAttendees = await getUsersWithSimilarAttendance(event.category);
    pastAttendees.forEach(user => targetUsers.add(user.id));
  }

  // Add specific users
  targetSpecificUsers.forEach(userId => targetUsers.add(userId));

  // Get user details
  const allUsersSnap = await getDocs(collection(db, "users"));
  const usersToNotify = allUsersSnap.docs
    .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
    .filter(u => targetUsers.has(u.id));

  // Send notifications
  const notificationPromises = usersToNotify.map(user => {
    const language = user.preferred_language || 'en';
    return sendNotificationToUser(user.id, {
      type: 'event',
      title_en: `New Event: ${event.title_en}`,
      title_ar: `فعالية جديدة: ${event.title_ar || event.title_en}`,
      content_en: `A new ${event.category} event has been posted. Check it out!`,
      content_ar: `تم نشر فعالية ${event.category} جديدة. تحقق منها!`,
      link: `/MemberEvents`,
      priority: event.category === 'urgent' ? 'high' : 'normal',
      related_id: event.id
    });
  });

  await Promise.all(notificationPromises);
  return usersToNotify.length;
}

// Send RSVP reminder for upcoming event (24 hours before)
export async function sendRSVPReminder(event) {
  if (!event.rsvp_list || event.rsvp_list.length === 0) return 0;

  const notificationPromises = event.rsvp_list.map(rsvp => {
    const user = { id: rsvp.user_id, preferred_language: 'en' }; // Would fetch from DB in production
    
    return sendNotificationToUser(rsvp.user_id, {
      type: 'event',
      title_en: `Reminder: ${event.title_en} Tomorrow`,
      title_ar: `تذكير: ${event.title_ar || event.title_en} غداً`,
      content_en: `Don't forget! You're registered for "${event.title_en}" starting ${new Date(event.start_date).toLocaleString()}. Location: ${event.location || 'TBA'}`,
      content_ar: `لا تنسى! أنت مسجل في "${event.title_ar || event.title_en}" التي تبدأ ${new Date(event.start_date).toLocaleString()}. الموقع: ${event.location || 'سيتم تحديده'}`,
      link: `/MemberEvents`,
      priority: 'high',
      related_id: event.id
    });
  });

  await Promise.all(notificationPromises);
  return event.rsvp_list.length;
}

// Send event update notification to RSVPed users
export async function sendEventUpdateNotification(event, updateMessage) {
  if (!event.rsvp_list || event.rsvp_list.length === 0) return 0;

  const allUsersSnap = await getDocs(collection(db, "users"));
  const rsvpedUserIds = event.rsvp_list.map(r => r.user_id);
  const usersToNotify = allUsersSnap.docs
    .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
    .filter(u => {
      const notifPrefs = u.notification_preferences || {};
      return rsvpedUserIds.includes(u.id) && notifPrefs.event_updates !== false;
    });

  const notificationPromises = usersToNotify.map(user => {
    return sendNotificationToUser(user.id, {
      type: 'event',
      title_en: `Event Update: ${event.title_en}`,
      title_ar: `تحديث الفعالية: ${event.title_ar || event.title_en}`,
      content_en: updateMessage.en || `The event "${event.title_en}" has been updated. Check the details.`,
      content_ar: updateMessage.ar || `تم تحديث فعالية "${event.title_ar || event.title_en}". تحقق من التفاصيل.`,
      link: `/MemberEvents`,
      priority: 'normal',
      related_id: event.id
    });
  });

  await Promise.all(notificationPromises);
  return usersToNotify.length;
}

// Send event cancellation notification
export async function sendEventCancellationNotification(event, reason = '') {
  if (!event.rsvp_list || event.rsvp_list.length === 0) return 0;

  const notificationPromises = event.rsvp_list.map(rsvp => {
    return sendNotificationToUser(rsvp.user_id, {
      type: 'event',
      title_en: `Event Cancelled: ${event.title_en}`,
      title_ar: `فعالية ملغاة: ${event.title_ar || event.title_en}`,
      content_en: `Unfortunately, the event "${event.title_en}" has been cancelled. ${reason}`,
      content_ar: `للأسف، تم إلغاء فعالية "${event.title_ar || event.title_en}". ${reason}`,
      link: `/MemberEvents`,
      priority: 'urgent',
      related_id: event.id
    });
  });

  await Promise.all(notificationPromises);
  return event.rsvp_list.length;
}

// Check for events needing RSVP reminders (24h before)
export async function checkAndSendRSVPReminders() {
  try {
    const events = (await fetchAllEvents(100)).filter(event => event.status === 'published');
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const dayAfterTomorrow = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    let totalSent = 0;

    for (const event of events) {
      const eventDate = new Date(event.start_date);
      
      // Send reminder if event is between 24-25 hours away and reminder hasn't been sent
      if (eventDate >= tomorrow && eventDate <= dayAfterTomorrow && !event.reminder_24h_sent) {
        const sent = await sendRSVPReminder(event);
        totalSent += sent;
        
        // Mark reminder as sent
        await updateEvent(event.id, { reminder_24h_sent: true });
      }
    }

    return totalSent;
  } catch (error) {
    console.error("Error checking RSVP reminders:", error);
    return 0;
  }
}

// Check for events needing 1-hour reminders
export async function checkAndSendOneHourReminders() {
  try {
    const events = (await fetchAllEvents(100)).filter(event => event.status === 'published');
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    const oneHourFifteenMins = new Date(now.getTime() + 75 * 60 * 1000);

    let totalSent = 0;

    for (const event of events) {
      const eventDate = new Date(event.start_date);
      
      // Send reminder if event is between 60-75 minutes away and reminder hasn't been sent
      if (eventDate >= oneHourFromNow && eventDate <= oneHourFifteenMins && !event.reminder_1h_sent) {
        if (event.rsvp_list && event.rsvp_list.length > 0) {
          const notificationPromises = event.rsvp_list.map(rsvp => {
            return sendNotificationToUser(rsvp.user_id, {
              type: 'event',
              title_en: `Starting Soon: ${event.title_en}`,
              title_ar: `تبدأ قريباً: ${event.title_ar || event.title_en}`,
              content_en: `"${event.title_en}" starts in 1 hour at ${event.location || 'the venue'}!`,
              content_ar: `"${event.title_ar || event.title_en}" تبدأ خلال ساعة في ${event.location || 'المكان'}!`,
              link: `/MemberEvents`,
              priority: 'urgent',
              related_id: event.id
            });
          });

          await Promise.all(notificationPromises);
          totalSent += event.rsvp_list.length;
        }
        
        // Mark reminder as sent
        await updateEvent(event.id, { reminder_1h_sent: true });
      }
    }

    return totalSent;
  } catch (error) {
    console.error("Error checking 1-hour reminders:", error);
    return 0;
  }
}
