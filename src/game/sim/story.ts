import type { OutfitId } from "./closet";
import type { RoomId } from "./collision";

export interface DialogueLine {
  speaker: string;
  text: string;
}

/** What Elise says when the game starts. */
export const INTRO_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "Ughh, another day.. just great.." },
  { speaker: "Elise", text: "Guess I should see what we have for breakfast" },
];
/** What she says when she checks the fridge. */
export const FRIDGE_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "Hmm, there's barely anything in here" },
  { speaker: "Elise", text: "Guess I should visit the grocery store" },
];
/** What she says at the closet before she has opened the fridge. */
export const CLOSET_REFUSAL_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "Now is not the time for changing clothes!" },
];
/** What she says at the front door in anything but her casual outfit. */
export const GOING_OUT_REFUSAL_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "I can't go out wearing this" },
];
/** What she says at the instant ramen shelf. */
export const RAMEN_LINES: DialogueLine[] = [{ speaker: "Elise", text: "Ah, guess I'll get some instant ramen" }];
/** Paying at the cash register. */
export const CASHIER_LINES: DialogueLine[] = [
  { speaker: "Cashier", text: "Oh Elise, instant ramen again?" },
  { speaker: "Elise", text: "Yep, put it on his bill" },
  { speaker: "Cashier", text: "Sure will" },
];
/** What she says when she comes home and finds Aly on the sofa. */
export const HOME_LINES: DialogueLine[] = [{ speaker: "Elise", text: "Aly? What are you doing here" }];
/** What the two of them say once Aly has walked over; after the last line she leaves by the front door. */
export const ALY_LINES: DialogueLine[] = [
  { speaker: "Aly", text: "Oh, don't mind me, I just had to take a washroom break" },
  { speaker: "Elise", text: "What?! My apartment is not your personal washroom." },
  { speaker: "Aly", text: "Yes, yes. Thanks though. See you later." },
];
/** What the cashier says when she talks to him from his own side of the counter. */
export const WRONG_SIDE_LINES: DialogueLine[] = [
  { speaker: "Cashier", text: "Maybe you should get on the right side first.." },
];
/** The quest the opening dialogue hands out. */
export const FRIDGE_QUEST = "Check the fridge";
/** The quests she gets once she has talked at the fridge. */
export const CLOTHES_QUEST = "Change your clothes";
export const STORE_QUEST = "Get to the store";
/** The quests she gets on walking into the store, and the one after she has paid. */
export const FOOD_QUEST = "Get some food";
export const PAY_QUEST = "Pay at the cash register";
export const HOME_QUEST = "Go back home";

export type QuestId = "fridge" | "clothes" | "store" | "food" | "pay" | "home";
export interface Quest {
  id: QuestId;
  title: string;
  done: boolean;
}

export interface Story {
  /** The dialogue being spoken: the opening lines first, later the fridge lines. */
  script: DialogueLine[];
  /** Index of the line on screen, or null while nobody is talking. */
  line: number | null;
  /** The quests on screen, in the order they are listed. */
  quests: Quest[];
  /** Seconds into the "Elise opens the fridge" clip, or null while it is not on screen. */
  fridgeScene: number | null;
  /** True once she has opened the fridge: only then does the closet let her change. */
  fridgeChecked: boolean;
  /** Her talk with Aly, which starts once Aly has walked over: when it is done, Aly leaves. */
  friendTalk: "before" | "talking" | "done";
}

/** The clip stops here and holds until she has finished talking. */
export const FRIDGE_FREEZE_SECONDS = 3.4;

export function createStory(): Story {
  return { script: INTRO_LINES, line: 0, quests: [], fridgeScene: null, fridgeChecked: false, friendTalk: "before" };
}

export function currentLine(s: Story): DialogueLine | null {
  return s.line === null ? null : (s.script[s.line] ?? null);
}

/**
 * Show the next line; after the last one the dialogue closes and the fridge clip gives
 * way to the playable character. The opening hands out "Check the fridge"; her lines at
 * the fridge replace it with "Change your clothes" and "Get to the store"; paying at the
 * cash register replaces the store quests with "Go back home".
 */
export function advanceDialogue(s: Story): void {
  if (s.line === null) return;
  if (s.line + 1 < s.script.length) {
    s.line += 1;
    return;
  }
  s.line = null;
  s.fridgeScene = null;
  if (s.script === INTRO_LINES) {
    s.quests = [{ id: "fridge", title: FRIDGE_QUEST, done: false }];
  } else if (s.script === FRIDGE_LINES) {
    s.quests = [
      { id: "clothes", title: CLOTHES_QUEST, done: false },
      { id: "store", title: STORE_QUEST, done: false },
    ];
  } else if (s.script === CASHIER_LINES) {
    s.quests = [{ id: "home", title: HOME_QUEST, done: false }];
  } else if (s.script === ALY_LINES) {
    s.friendTalk = "done";
  }
}

/** Aly has walked over to her: the two of them talk, once. Waits while another line is still on screen. */
export function meetFriend(s: Story): boolean {
  if (s.friendTalk !== "before" || s.line !== null) return false;
  s.friendTalk = "talking";
  s.script = ALY_LINES;
  s.line = 0;
  return true;
}

export function findQuest(s: Story, id: QuestId): Quest | null {
  return s.quests.find((q) => q.id === id) ?? null;
}

/**
 * She picked an outfit at the closet. Anything other than the pajamas she woke up in
 * finishes "Change your clothes". Returns true on the pick that finishes it.
 */
export function changeClothes(s: Story, outfit: OutfitId): boolean {
  const quest = findQuest(s, "clothes");
  if (!quest || quest.done || outfit === "pajamas") return false;
  quest.done = true;
  return true;
}

/** Outfits can be changed only after she has opened the fridge. */
export function canChangeClothes(s: Story): boolean {
  return s.fridgeChecked;
}

/** She tried the closet too early: she says so instead. Returns true when the line starts. */
export function refuseCloset(s: Story): boolean {
  if (s.line !== null || canChangeClothes(s)) return false;
  s.script = CLOSET_REFUSAL_LINES;
  s.line = 0;
  return true;
}

/** The front door will not open in this outfit: she says so instead. Returns true when the line starts. */
export function refuseGoingOut(s: Story): boolean {
  if (s.line !== null) return false;
  s.script = GOING_OUT_REFUSAL_LINES;
  s.line = 0;
  return true;
}

/**
 * She walked into a room. First arriving in the store replaces "Get to the store" with
 * "Get some food" and "Pay at the cash register"; arriving in the living room finishes
 * "Go back home", and she speaks to Aly, who is waiting there. Returns true when the quests change.
 */
export function arriveIn(s: Story, room: RoomId): boolean {
  if (room === "store" && findQuest(s, "store")) {
    s.quests = [
      { id: "food", title: FOOD_QUEST, done: false },
      { id: "pay", title: PAY_QUEST, done: false },
    ];
    return true;
  }
  const home = findQuest(s, "home");
  if (room === "living" && home && !home.done) {
    home.done = true;
    s.script = HOME_LINES;
    s.line = 0;
    return true;
  }
  return false;
}

/** A spot in a room that answers one press of E. */
export interface Spot {
  room: RoomId;
  zone: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Where the prompt floats. */
  icon: { x: number; y: number; z: number };
}

function inSpot(spot: Spot, room: RoomId, x: number, z: number): boolean {
  const { minX, maxX, minZ, maxZ } = spot.zone;
  return room === spot.room && x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

/** The instant ramen: the floor along the store's back shelves, marked in light blue. */
export const RAMEN = {
  room: "store" as RoomId,
  /** The marked floor. */
  mark: { minX: 2.85, maxX: 4.16, minZ: -3.05, maxZ: -2.63 },
  // The shelf stops her a little short of or past the mark's back edge, so the zone reaches into it.
  zone: { minX: 2.85, maxX: 4.16, minZ: -3.15, maxZ: -2.63 },
  icon: { x: 3.5, y: 1.15, z: -3.3 },
};

/** The cashier behind the checkout counter, and where Elise stands to talk to him. */
export const CASHIER = {
  room: "store" as RoomId,
  stand: { x: 4.85, z: 2.21 },
  // The counter stops her just past 2.7, so the zone reaches a little further than that.
  zone: { minX: 2.35, maxX: 2.8, minZ: 1.71, maxZ: 2.91 },
  icon: { x: 4.75, y: 1.45, z: 2.21 },
};

/** The cashier's own side of the counter, beside him: talking to him from here does not count as paying. */
export const WRONG_SIDE: Spot = {
  room: "store",
  zone: { minX: 4.92, maxX: 5.41, minZ: 1.39, maxZ: 1.79 },
  icon: CASHIER.icon,
};

export function canTalkFromWrongSide(s: Story, room: RoomId, x: number, z: number): boolean {
  return s.line === null && inSpot(WRONG_SIDE, room, x, z);
}

/** One press of E behind the counter: he sends her round to the front. Nothing else changes. */
export function talkFromWrongSide(s: Story, room: RoomId, x: number, z: number): boolean {
  if (!canTalkFromWrongSide(s, room, x, z)) return false;
  s.script = WRONG_SIDE_LINES;
  s.line = 0;
  return true;
}

export function canGetFood(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "food");
  return s.line === null && !!quest && !quest.done && inSpot(RAMEN, room, x, z);
}

/** One press of E at the shelf: she takes the ramen and says so. */
export function getFood(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "food");
  if (!quest || !canGetFood(s, room, x, z)) return false;
  quest.done = true;
  s.script = RAMEN_LINES;
  s.line = 0;
  return true;
}

/** The cashier answers only once she has her food. */
export function canPay(s: Story, room: RoomId, x: number, z: number): boolean {
  const food = findQuest(s, "food");
  const pay = findQuest(s, "pay");
  return s.line === null && !!food?.done && !!pay && !pay.done && inSpot(CASHIER, room, x, z);
}

/** One press of E at the counter: she pays, and the two of them talk. */
export function payCashier(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "pay");
  if (!quest || !canPay(s, room, x, z)) return false;
  quest.done = true;
  s.script = CASHIER_LINES;
  s.line = 0;
  return true;
}

/** The floor in front of the fridge, in the living room's kitchen. */
export const FRIDGE = {
  room: "living" as RoomId,
  zone: { minX: 1.45, maxX: 2.45, minZ: -4.05, maxZ: -3.05 },
  /** Where the prompt floats: on the fridge door. */
  icon: { x: 1.96, y: 1.25, z: -4.1 },
};

/** True when she stands at the fridge while the quest still asks for it. */
export function canCheckFridge(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "fridge");
  if (!quest || quest.done || room !== FRIDGE.room) return false;
  const { minX, maxX, minZ, maxZ } = FRIDGE.zone;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

/** One press of E finishes the quest and starts the clip of her opening the fridge. */
export function checkFridge(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "fridge");
  if (!canCheckFridge(s, room, x, z) || !quest) return false;
  quest.done = true;
  s.fridgeChecked = true;
  s.fridgeScene = 0;
  return true;
}

/** Skip the fridge clip and what she says in it: the quests that follow are handed out at once. */
export function skipFridgeScene(s: Story): boolean {
  if (s.fridgeScene === null) return false;
  s.script = FRIDGE_LINES;
  s.line = FRIDGE_LINES.length - 1;
  advanceDialogue(s);
  return true;
}

/** Play the clip up to its freeze. Returns true once, on the step it freezes and she starts to talk. */
export function stepFridgeScene(s: Story, dt: number): boolean {
  if (s.fridgeScene === null || s.fridgeScene >= FRIDGE_FREEZE_SECONDS) return false;
  s.fridgeScene = Math.min(s.fridgeScene + dt, FRIDGE_FREEZE_SECONDS);
  if (s.fridgeScene < FRIDGE_FREEZE_SECONDS) return false;
  s.script = FRIDGE_LINES;
  s.line = 0;
  return true;
}
