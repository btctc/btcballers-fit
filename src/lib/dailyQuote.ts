// The line of the day on Today (Coach T, 2026-12-02).
//
// One line a day, the same for everyone, picked from the date. Nothing is saved and nothing is
// sent. The themes are Coach T's: a growth mindset, putting the time in, and how champions carry
// themselves. No names are shown. His rule is no player names in the app, and a line with no
// name on it can never be credited to the wrong person.
//
// To add a line, put it in quotes with a comma after it. Keep it short enough to read at a glance.

import { sayings } from "@/lib/sayings";

// Lines Coach T picked on 2026-12-02 from his own list.
const PICKED: string[] = [
  "Temporary discomfort leads to permanent improvement.",
  "Perfection is not attainable, but if we chase perfection we can catch excellence.",
  "Losing is medicine. It doesn't taste good, but it makes you better.",
  "Whatever you're not good at, state it honestly and end with \"yet.\"",
  "How you do anything is how you do everything.",
  "Without commitment you will never start. Without consistency you will never finish.",
  "Change your \"what if\" to \"even if.\"",
  "Real work will work.",
  "It's not what you're capable of. It's what you're willing to do.",
  "Changing our language changes our approach. Changing our approach changes our outcomes.",
  "What you know is limited. What you don't know is limitless.",
  "Comparison is the thief of joy.",
  "Run your lane.",
  "Be a good person.",
  "You can let your circumstances control your attitude, or let your attitude control your circumstances.",
  "NOW: No Opportunity Wasted.",
  "Wannabes don't produce honey.",
];

// Lines written for the app in the same spirit. STATUS: Draft. Coach T has not read these yet.
const WRITTEN: string[] = [
  "You are not behind. You are just not there yet.",
  "Effort is a skill. Practice it.",
  "The work you do alone shows up when everyone is watching.",
  "Hard is how you know it is working.",
  "Mistakes are information. Use them.",
  "Nobody is born a shooter. Shooters are made one make at a time.",
  "Being coachable is a talent.",
  "A bad day of work still beats a good day of excuses.",
  "Small work every day beats big work once in a while.",
  "Ask the question. The smart players always do.",
  "Your next rep matters more than your last one.",
  "Do the boring things well.",
  "Confidence is earned in an empty gym.",
  "Great teammates make everybody better.",
  "Starting is the hardest rep.",
  "If it was easy, everybody would have it.",
  "Listen first. Then compete.",
  "Get a little better today. Then do it again tomorrow.",
  "Finish the drill the way you started it.",
  "Talent gets you noticed. Habits keep you there.",
  "The scoreboard tells you what happened. The work decides what happens next.",
  "Struggle means you are learning something new.",
  "Be the hardest worker in the gym and the kindest person in it.",
  "You cannot control the whistle. You can control your effort.",
  "Feedback is a gift. Say thank you and get to work.",
  "Slow is fine. Stopping is not.",
  "Win the day in front of you.",
  "Learn from the loss. Leave the rest.",
  "Champions do the extra when nobody asks.",
  "Not there yet is still on the way.",
  "Earn it in practice. Enjoy it in the game.",
  "Good players want the ball. Great players want to get better.",
  "Fix one thing today.",
  "Every shooter misses. The good ones keep shooting.",
  "Bring energy. It is free.",
  "Body language talks. Make sure it says the right thing.",
  "The game rewards the ones who keep showing up.",
  "Hard work is a choice you get to make every day.",
  "Be proud of how you worked, not just how you scored.",
  "Fall short, learn why, go again.",
  "Thank the people who rebound for you.",
  "You get what you repeat.",
  "Make the next play.",
  "Listen to learn, not to answer.",
  "Being nervous means you care. Breathe and play.",
  "Great is a lot of good days in a row.",
  "Do it right, then do it fast.",
];

// Coach T's own words from his season letter are in the rotation too.
export const QUOTES: string[] = [...PICKED, ...sayings, ...WRITTEN];

// A step that shares no factor with the number of lines walks through every one of them before
// any repeats, and keeps lines that sit next to each other in the list apart on the calendar.
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const stepFor = (n: number) => {
  let step = 37;
  while (gcd(step, n) !== 1) step += 1;
  return step;
};
// `day` is "YYYY-MM-DD". The same day always gives the same line.
export function quoteFor(day: string, list: string[] = QUOTES): string {
  const [y, m, d] = day.split("-").map(Number);
  const n = Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
  return list[(((n * stepFor(list.length)) % list.length) + list.length) % list.length];
}
