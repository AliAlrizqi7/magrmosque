import { fetchForumTopicById, fetchForumPosts } from "@/services/forumService";
import { createNotificationForUser } from "@/services/notificationsService";

/**
 * Send notification to topic author when someone replies
 */
export async function sendReplyNotification(post, topicId, topicTitle) {
  try {
    const topicData = await fetchForumTopicById(topicId);
    if (!topicData) return;
    
    // Don't notify if replying to own topic
    if (topicData.author_id === post.author_id) return;

    if (topicData.author_id) {
      await createNotificationForUser(topicData.author_id, {
        type: "forum",
        message: `${post.author_name} replied to "${topicTitle}"`,
        linkTo: `/ForumTopic?id=${topicId}`,
      });
    }

    // Also notify other participants who have replied to this topic
    const allPosts = await fetchForumPosts(topicId);
    const participantIds = new Set(allPosts.map(p => p.author_id));
    participantIds.delete(post.author_id); // Don't notify the person who just posted
    participantIds.delete(topicData.author_id); // Already notified above

    for (const participantId of participantIds) {
      if (!participantId) continue;
      await createNotificationForUser(participantId, {
        type: "forum",
        message: `${post.author_name} replied to "${topicTitle}"`,
        linkTo: `/ForumTopic?id=${topicId}`,
      });
    }
  } catch (error) {
    console.error("Error sending reply notification:", error);
  }
}

export default { sendReplyNotification };
