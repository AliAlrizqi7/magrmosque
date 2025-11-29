import { addDays, addWeeks, addMonths, isBefore, isAfter } from "date-fns";
import { fetchAllEvents, updateEvent } from "@/services/eventsService";
import { createNotificationForUser } from "@/services/notificationsService";

/**
 * Service for automated event management tasks
 * - Auto-complete events after end date
 * - Generate recurring event instances
 * - Clean up past events
 */

// Automatically mark events as completed after end date
export async function autoCompleteEvents() {
  try {
    const events = (await fetchAllEvents(200)).filter(
      (event) => event.status === 'published' && event.auto_complete_enabled
    );

    const now = new Date();
    let completedCount = 0;

    for (const event of events) {
      const endDate = new Date(event.end_date || event.start_date);
      
      // Check if event ended more than 1 hour ago
      const oneHourAfterEnd = new Date(endDate.getTime() + 60 * 60 * 1000);
      
      if (now > oneHourAfterEnd) {
        await updateEvent(event.id, { status: 'completed' });
        completedCount++;
        
        // Send thank you notification to attendees
        if (event.rsvp_list && event.rsvp_list.length > 0) {
          const notificationPromises = event.rsvp_list.map(rsvp =>
            createNotificationForUser(rsvp.user_id, {
              type: 'event',
              message: `Thank you for attending: ${event.title_en}`,
              linkTo: `/MemberEvents`,
            })
          );
          await Promise.all(notificationPromises);
        }
      }
    }

    return completedCount;
  } catch (error) {
    console.error("Error auto-completing events:", error);
    return 0;
  }
}

// Generate recurring event instances
export async function generateRecurringInstances(parentEvent, numberOfInstances = 10) {
  if (!parentEvent.is_recurring || !parentEvent.recurrence_pattern) {
    return [];
  }

  const { frequency, interval, end_type, end_after_occurrences, end_date, days_of_week } = parentEvent.recurrence_pattern;
  const instances = [];
  let currentDate = new Date(parentEvent.start_date);
  const eventDuration = new Date(parentEvent.end_date).getTime() - new Date(parentEvent.start_date).getTime();

  // Check how many instances to generate
  let maxInstances = numberOfInstances;
  if (end_type === 'after_occurrences') {
    maxInstances = Math.min(numberOfInstances, end_after_occurrences || 10);
  }

  for (let i = 0; i < maxInstances; i++) {
    // Calculate next occurrence date
    if (frequency === 'daily') {
      currentDate = addDays(currentDate, interval || 1);
    } else if (frequency === 'weekly') {
      currentDate = addWeeks(currentDate, interval || 1);
    } else if (frequency === 'biweekly') {
      currentDate = addWeeks(currentDate, 2 * (interval || 1));
    } else if (frequency === 'monthly') {
      currentDate = addMonths(currentDate, interval || 1);
    }

    // Check if we've passed the end date
    if (end_type === 'on_date' && end_date && isAfter(currentDate, new Date(end_date))) {
      break;
    }

    // Create instance data
    const instanceStartDate = new Date(currentDate);
    const instanceEndDate = new Date(instanceStartDate.getTime() + eventDuration);

    const instanceData = {
      ...parentEvent,
      id: undefined, // Remove ID so a new one is generated
      created_date: undefined,
      updated_date: undefined,
      parent_event_id: parentEvent.id,
      occurrence_date: instanceStartDate.toISOString(),
      start_date: instanceStartDate.toISOString(),
      end_date: instanceEndDate.toISOString(),
      rsvp_list: [], // Reset RSVP list for each instance
      rsvp_count: 0,
      reminder_24h_sent: false,
      reminder_1h_sent: false
    };

    instances.push(instanceData);
  }

  return instances;
}

// Create recurring event instances in database
export async function createRecurringInstances(parentEventId) {
  // TODO: Replace with Firebase Function call: functions.httpsCallable("events_createRecurringInstances")
  return { count: 0, message: "AI feature to be implemented." };
}

// Check and generate recurring instances for all recurring events
export async function checkAndGenerateRecurringEvents() {
  // TODO: Replace with Firebase Function call: functions.httpsCallable("events_checkRecurring")
  return { count: 0, message: "AI feature to be implemented." };
}

// Clean up old completed events (older than 6 months)
export async function cleanupOldEvents() {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const oldEvents = (await fetchAllEvents(500)).filter((event) => event.status === 'completed');

    let archivedCount = 0;

    for (const event of oldEvents) {
      const endDate = new Date(event.end_date || event.start_date);
      
      if (isBefore(endDate, sixMonthsAgo)) {
        // Instead of deleting, we could archive or just leave them
        // For now, we'll just count them
        archivedCount++;
      }
    }

    return archivedCount;
  } catch (error) {
    console.error("Error cleaning up old events:", error);
    return 0;
  }
}
