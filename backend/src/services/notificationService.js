import Notification from "../models/Notification.js";
import Item from "../models/Item.js";

/** Persist a single notification. Never throws for the caller's main flow. */
export async function notify({ user, type, title, message, link = "", item, match, claim }) {
  try {
    return await Notification.create({ user, type, title, message, link, item, match, claim });
  } catch (err) {
    console.warn("[notification] failed to create:", err.message);
    return null;
  }
}

/**
 * Notifies every reporter involved in a set of AI matches. A match pairs a
 * lost item with a found item; both owners are notified (deduplicated).
 */
export async function createNotificationsForItemMatch(sourceItem, matches) {
  const sourceReporter = String(sourceItem.reporter);

  // Resolve counterpart reporters for all involved items in one query.
  const counterpartIds = matches
    .map((m) => (String(m.lostItem) === String(sourceItem._id) ? m.foundItem : m.lostItem))
    .map((id) => String(id));
  const counterpartItems = await Item.find({ _id: { $in: counterpartIds } })
    .select("reporter title")
    .lean();
  const counterpartById = new Map(counterpartItems.map((c) => [String(c._id), c]));

  for (const match of matches) {
    const counterpartId =
      String(match.lostItem) === String(sourceItem._id) ? match.foundItem : match.lostItem;
    const counterpart = counterpartById.get(String(counterpartId));

    await notify({
      user: sourceReporter,
      type: "match",
      title: "New potential match found",
      message: `AI found a possible match (${match.score}% confidence) for "${sourceItem.title}".`,
      link: "/matches",
      item: sourceItem._id,
      match: match._id,
    });

    if (counterpart && String(counterpart.reporter) !== sourceReporter) {
      await notify({
        user: counterpart.reporter,
        type: "match",
        title: "New potential match found",
        message: `An item you reported may match "${sourceItem.title}" (${match.score}% confidence).`,
        link: "/matches",
        item: counterpart._id,
        match: match._id,
      });
    }
  }
}

export default { notify, createNotificationsForItemMatch };
