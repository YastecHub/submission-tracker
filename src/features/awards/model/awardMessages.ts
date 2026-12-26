/** What Class Nexium tells each winner. The first match for the award's title is used. */
const MESSAGES: Array<[RegExp, string]> = [
  [/well-dressed/i, 'You make a regular lecture day look like an event. Keep showing up as yourself, we are taking notes.'],
  [/fashionable/i, 'Style is easy to copy. Confidence is not, and you wear yours so well. Keep setting the pace.'],
  [/attractive/i, 'The looks, yes. But it is how you carry yourself that we remember. Never dim that light.'],
  [/sociable|popular/i, 'You know everybody, and everybody feels known by you. That is a rare gift. Keep bringing us together.'],
  [/funniest/i, 'You got us through the hard weeks one laugh at a time. Please never become serious.'],
  [/approachable/i, 'You never made anyone feel like a stranger. This class is warmer because you are in it.'],
  [/dramatic/i, 'Life in this class would be so quiet without you. Stay loud, stay you, the stage is yours.'],
  [/valuable/i, 'Take you out and this class is not the same. Thank you for all you give, even when nobody claps.'],
  [/athlete/i, 'Discipline, heart and speed. Go and chase it, and look up at the stands. That noise will be us.'],
  [/answer for everything/i, 'There is always an answer, and it is always you. Stay curious, it will take you very far.'],
  [/not reading/i, 'You said you were not reading. Your results said something else. Keep winning, but next time tell us the truth.'],
  [/celebrity/i, 'We knew you before the cameras did. When the world catches up, remember your classmates.'],
  [/famous in the pharmacy/i, 'One day your name will be on the programme, and we will say we sat beside you. Go and make it true.'],
  [/gist/i, 'If it happened, you knew first. Thank you for keeping us close, and for the ones you kept to yourself.'],
  [/become a lecturer/i, 'You explain it better than the slides. Someone will love this course one day because of you.'],
  [/married/i, 'You love people properly, and it shows. Whenever the day comes, save this whole class a table.'],
  [/travel/i, 'The world is big and you were made to see it. Go far, and bring your stories back to us.'],
  [/sly/i, 'We never see it coming, and we still love you. Keep us on our toes, just answer your calls.'],
  [/president/i, 'You already lead, title or not. When you are ready to run, you have a whole class behind you.'],
  [/politician/i, 'You can move a room with your words. Use that voice for people who need one. We believe in you.'],
  [/disappear/i, 'Go quietly, build loudly. When you come back with the success story, we will be here cheering.'],
  [/renowned pharmacist/i, 'Your care and your brain will change lives. The world needs the pharmacist you are becoming.'],
  [/\bbgs\b|graduating/i, 'We see the late nights and the early mornings. Keep going. The top has your name on it.'],
  [/out with a lecturer/i, 'You speak up when the rest of us go quiet. Keep that courage, the world has need of it.'],
  [/entrepreneur/i, 'You see a business where we see a problem. Build it, and build it big. We will be your first customers.'],
  [/supportive/i, 'You carried people and never announced it. We noticed, every time. Thank you for being our person.'],
  [/influential|\bDE student/i, 'You joined us along the way and made it feel like you were always here. This class is better for it.'],
  [/dependable/i, 'When you say you will, you do. That is worth more than talent. Thank you for never dropping us.'],
  [/outstanding/i, 'Some people pass through a class. You left a mark on this one. Keep being exactly who you are.'],
  [/ghost/i, 'We hardly saw you, but you were always one of us. Come around more often, we like having you here.'],
];
const ANY_AWARD = 'Your own classmates chose you for this. Hold your head high and keep going, we are proud of you.';

export function messageFor(title: string): string {
  return MESSAGES.find(([pattern]) => pattern.test(title))?.[1] ?? ANY_AWARD;
}
