export interface EmojiGroup {
  key: string;
  label: string;
  icon: string;
  items: string[];
}

const group = (key: string, label: string, icon: string, list: string): EmojiGroup => ({ key, label, icon, items: list.split(' ') });

export const EMOJI_GROUPS: readonly EmojiGroup[] = [
  group('smileys', 'Smileys', '😀', '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😋 😛 😜 🤪 🤗 🤭 🤫 🤔 😐 😑 😶 😏 😒 🙄 😬 😔 😪 😴 😷 🤒 🤕 🤧 🥵 🥶 😵 🤯 😎 🤓 😕 😟 🙁 😮 😲 😳 🥺 😨 😰 😥 😢 😭 😱 😖 😞 😓 😩 😫 🥱 😤 😡 😠 🥳 💩 🤡 👻 🤖'),
  group('people', 'Hands and people', '👍', '👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💅 💪 👀 👂 👃 👄 🧠 🦷 👶 👦 👧 👨 👩 👴 👵 👨‍⚕️ 👩‍⚕️ 👨‍💻 👩‍💻 👨‍💼 👩‍💼 🙋‍♂️ 🙋‍♀️ 🙆‍♂️ 🙆‍♀️ 🤷‍♂️ 🤷‍♀️ 🤦‍♂️ 🤦‍♀️ 💇‍♂️ 💇‍♀️ 💆‍♂️ 💆‍♀️ 🏃‍♂️ 🏃‍♀️'),
  group('hearts', 'Hearts and symbols', '❤️', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💖 💗 💯 ✅ ☑️ ✔️ ❌ ❎ ❓ ❗ ⚠️ 🚫 ⭐ 🌟 ✨ ⚡ 🔥 💥 💫 💤 💬 💭 🔔 🔕 ➕ ➖ ➡️ ⬅️ ⬆️ ⬇️ 🔄 🆕 🆗 🆘 🔴 🟠 🟡 🟢 🔵 🟣'),
  group('work', 'Work', '💼', '💼 📁 📂 📅 📆 📈 📉 📊 📋 📌 📍 📎 📏 ✂️ 🖊️ ✏️ 📝 🔍 🔒 🔓 🔑 📞 ☎️ 📱 💻 🖥️ 🖨️ 📷 📸 🎥 📧 📩 📤 📥 📦 🏷️ 💡 🔋 🔌 ⏰ ⏱️ ⏳ 💰 💵 💳 🧾 🏥 🏢 🏠 🚪 🛒 🩺 💉 💊 🩹 🧴 🧼 🧪 🔬'),
  group('fun', 'Food and fun', '🎉', '🎉 🎊 🎂 🍰 🎁 🎈 🏆 🥇 🥈 🥉 🎯 🎵 🎶 ⚽ 🏏 🏸 🎮 ☕ 🍵 🥤 🍕 🍔 🍟 🍚 🍛 🍜 🥗 🍎 🍌 🥭 🍇 🍉 🍫 🍪 🍿 🚗 🚌 🏍️ 🚲 ✈️ 🚆 🌍 ☀️ 🌤️ ☁️ 🌧️ 🌈 🌙 🌸 🌹 🌻 🌿 🍀 🐶 🐱 🐘 🦁 🦋'),
];

const VS16 = 0xfe0f;
const ZWJ = 0x200d;
const KEYCAP = 0x20e3;
const isSkin = (c: number) => c >= 0x1f3fb && c <= 0x1f3ff;
const isFlagPart = (c: number) => c >= 0x1f1e6 && c <= 0x1f1ff;
const isPicture = (c: number) =>
  (c >= 0x1f000 && c <= 0x1faff) || (c >= 0x2190 && c <= 0x21ff) || (c >= 0x2300 && c <= 0x27bf) || (c >= 0x2900 && c <= 0x297f) || (c >= 0x2b00 && c <= 0x2bff);

/** Splits text into what the user sees as one character (an emoji can be up to 7 code points) */
export const splitCharacters = (text: string): string[] => {
  const out: string[] = [];
  let last = 0; // last code point of the current character
  let flagParts = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) as number;
    const joins =
      out.length > 0 &&
      (code === VS16 || code === ZWJ || code === KEYCAP || isSkin(code) || last === ZWJ || (isFlagPart(code) && flagParts % 2 === 1));
    if (joins) {
      out[out.length - 1] += ch;
    } else {
      out.push(ch);
    }
    flagParts = isFlagPart(code) ? flagParts + 1 : 0;
    last = code;
  }
  return out;
};

/** 1 to 3 emojis and nothing else: shown big */
export const isBigEmoji = (text: string): boolean => {
  const parts = splitCharacters(text.replace(/\s/g, ''));
  return parts.length > 0 && parts.length <= 3 && parts.every(p => isPicture(p.codePointAt(0) as number));
};

/** Removes the character before `at` (what the backspace key does) */
export const removeBefore = (text: string, at: number): { text: string; at: number } => {
  const kept = splitCharacters(text.slice(0, at)).slice(0, -1).join('');
  return { text: kept + text.slice(at), at: kept.length };
};
