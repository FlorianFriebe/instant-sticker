/** Emoji tags offered in "Bearbeiten"; WhatsApp search uses 1–3 per sticker. */
export const EMOJI_CHOICES = [
  '😂', '😍', '😭', '😎', '🥰', '😡', '😱', '🤔',
  '👍', '👋', '🙏', '👏', '🔥', '❤️', '🎉', '✨',
  '😴', '🤣', '😅', '🙈', '💀', '🥳', '😘', '🤯',
];

export const MAX_EMOJI_TAGS = 3;

/** Adds or removes [emoji]; adding a fourth drops the oldest one. */
export function toggleEmoji(current: string[], emoji: string): string[] {
  if (current.includes(emoji)) return current.filter((e) => e !== emoji);
  return [...current, emoji].slice(-MAX_EMOJI_TAGS);
}
