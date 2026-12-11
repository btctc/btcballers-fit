// The concept registry: one record per basketball idea.
//
// Before this file, the IQ Game, Study hall, the diagrams and the 5 on 5 plays each knew a term
// only by how it was spelled, so "45 Cut" in the game and "Forty-Five Cut (45 Cut)" in Study hall
// did not know they were the same thing. Now each idea has one ID that never changes, one
// universal name, and a list of other names it goes by. Everything else points at the ID.
//
// Rules:
// - An ID is permanent. Rename the concept, keep the ID. Saved progress will depend on it.
// - `name` is the universal term. Other names coaches use go in `aliases`.
// - `status` starts at "draft". It moves to "source-supported" only when two sources are listed
//   in `sources`, and to "coach-approved" only when Coach T approved that exact concept.
//   Code never promotes a status by itself.
// - The definition text still lives in quiz.ts and playbookGlossary.ts for now. This file links
//   to them. The teaching fields (purpose, cues, mistakes, related) get filled in review batches.

import { z } from "zod";

export const reviewStatuses = ["draft", "source-supported", "coach-review-required", "coach-approved"] as const;

export const conceptSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "IDs are lowercase words joined by dashes"),
    name: z.string().min(2),
    aliases: z.array(z.string().min(2)),
    side: z.enum(["offense", "defense"]).optional(),
    studyTerm: z.string().optional(), // the exact entry in Study hall
    gameTerm: z.string().optional(), // the exact term in the IQ Game
    diagram: z.string().optional(), // key in diagrams.ts
    play: z.string().optional(), // id of a full 5 on 5 play that shows it
    status: z.enum(reviewStatuses).default("draft"),
    sources: z.array(z.object({ title: z.string().min(3), url: z.string().url().optional() })).default([]),
    purpose: z.string().optional(), // why a team uses it
    context: z.string().optional(), // when it shows up
    cues: z.array(z.string()).optional(), // what a player should see or say
    mistakes: z.array(z.string()).optional(), // common errors
    related: z.array(z.string()).optional(), // concept IDs
  })
  .strict()
  .refine((c) => c.studyTerm || c.gameTerm, "A concept must appear in Study hall or the IQ Game")
  .refine((c) => c.status === "draft" || c.status === "coach-review-required" || c.sources.length >= 2 || c.status === "coach-approved", "source-supported needs two sources");

export type Concept = z.infer<typeof conceptSchema>;
type ConceptInput = z.input<typeof conceptSchema>;

// Published references. A source is listed on a concept only when it defines that concept.
const AD = { title: "The Basketball Action Dictionary", url: "https://medium.com/thebasketballactiondictionary/the-basketball-action-dictionary-7a2e4f8835e7" };
const BD = { title: "The Basketball Dictionary (Dylan Murphy)", url: "https://medium.com/the-basketball-dictionary/the-basketball-dictionary-5c3835e9fe58" };
const FIBA = { title: "FIBA Europe Basketball Terminology", url: "https://assets.fiba.basketball/image/upload/documents-corporate-regional-offices-europe-programs-fiba-europe-coaching-certificate-fiba-europe-basketball-terminology.pdf" };

const BRK = { title: "Beyond the RK: How the Hostage Dribble Traps Point-of-Attack Defenders", url: "https://beyondtherk.substack.com/p/how-the-hostage-dribble-traps-point" };

const data: ConceptInput[] = [
  { id: "action", name: "Action", aliases: [], studyTerm: "Action" },
  { id: "angle", name: "Angle", aliases: ["Slot Ball Screen"], studyTerm: "Angle (Slot Ball Screen)", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "at-the-level", name: "At the Level", aliases: [], side: "defense", studyTerm: "At the Level", gameTerm: "At the Level", diagram: "atTheLevel", status: "source-supported", sources: [AD, FIBA] },
  { id: "attack", name: "Attack", aliases: [], studyTerm: "Attack" },
  { id: "attack-the-rim", name: "Attack the Rim", aliases: [], side: "offense", studyTerm: "Attack the Rim", gameTerm: "Attack the Rim" },
  { id: "away", name: "Away", aliases: [], studyTerm: "Away", sources: [AD], related: ["screen-away"] },
  { id: "screen-away", name: "Screen Away", aliases: [], side: "offense", studyTerm: "Screen Away", sources: [FIBA], related: ["away"] },
  { id: "backcut", name: "Backcut", aliases: ["Backdoor"], side: "offense", studyTerm: "Backcut (Backdoor)", gameTerm: "Backcut", diagram: "backcut", status: "source-supported", sources: [AD, FIBA] },
  { id: "ball-reversal", name: "Ball Reversal", aliases: [], side: "offense", studyTerm: "Ball Reversal", gameTerm: "Ball Reversal", diagram: "ballReversal", sources: [FIBA] },
  { id: "ball-screen", name: "Ball Screen", aliases: [], side: "offense", studyTerm: "Ball Screen", gameTerm: "Ball Screen", diagram: "roll", sources: [FIBA] },
  { id: "baseline", name: "Baseline", aliases: [], studyTerm: "Baseline", sources: [FIBA] },
  { id: "baseline-out-of-bounds", name: "Baseline Out of Bounds", aliases: ["BLOB"], side: "offense", studyTerm: "Baseline Out of Bounds (BLOB)", gameTerm: "BLOB", status: "source-supported", sources: [AD, FIBA] },
  { id: "big", name: "Big", aliases: [], studyTerm: "Big" },
  { id: "blitz", name: "Blitz", aliases: [], side: "defense", studyTerm: "Blitz", gameTerm: "Blitz", diagram: "blitz", status: "source-supported", sources: [AD, FIBA] },
  { id: "block", name: "Block", aliases: [], side: "offense", studyTerm: "Block", gameTerm: "Block", diagram: "block", sources: [FIBA] },
  { id: "boomerang", name: "Boomerang", aliases: [], side: "offense", studyTerm: "Boomerang", gameTerm: "Boomerang", diagram: "boomerang", status: "source-supported", sources: [AD, FIBA] },
  { id: "box", name: "Box", aliases: [], studyTerm: "Box", sources: [FIBA] },
  { id: "box-and-1", name: "Box-and-1", aliases: [], side: "defense", studyTerm: "Box-and-1", gameTerm: "Box-and-1", sources: [FIBA] },
  { id: "brush", name: "Brush", aliases: ["Brush Screen"], side: "offense", studyTerm: "Brush", gameTerm: "Brush Screen", status: "source-supported", sources: [AD, FIBA] },
  { id: "bump", name: "Bump", aliases: [], side: "defense", studyTerm: "Bump", gameTerm: "Bump", sources: [FIBA] },
  { id: "chase", name: "Chase", aliases: [], side: "defense", studyTerm: "Chase", gameTerm: "Chase", diagram: "chase" },
  { id: "chase-screen", name: "Chase Screen", aliases: [], studyTerm: "Chase Screen", diagram: "chase" },
  { id: "chin", name: "Chin", aliases: [], side: "offense", studyTerm: "Chin", gameTerm: "Chin", sources: [AD] },
  { id: "clear", name: "Clear", aliases: [], side: "offense", studyTerm: "Clear", gameTerm: "Clear", sources: [FIBA] },
  { id: "closeout", name: "Closeout", aliases: [], side: "defense", studyTerm: "Closeout", gameTerm: "Closeout", diagram: "closeout", sources: [FIBA] },
  { id: "contest", name: "Contest", aliases: [], side: "defense", studyTerm: "Contest", gameTerm: "Contest" },
  { id: "corner", name: "Corner", aliases: [], side: "offense", studyTerm: "Corner", gameTerm: "Corner", diagram: "corner" },
  { id: "cover", name: "Cover", aliases: [], studyTerm: "Cover" },
  { id: "crash", name: "Crash", aliases: [], side: "offense", studyTerm: "Crash", gameTerm: "Crash" },
  { id: "cross-screen", name: "Cross Screen", aliases: [], side: "offense", studyTerm: "Cross Screen", gameTerm: "Cross Screen", status: "source-supported", sources: [AD, FIBA] },
  { id: "curl", name: "Curl", aliases: [], side: "offense", studyTerm: "Curl", gameTerm: "Curl", diagram: "curl", sources: [FIBA] },
  { id: "cut", name: "Cut", aliases: [], side: "offense", studyTerm: "Cut", gameTerm: "Cut", diagram: "cut", sources: [FIBA] },
  { id: "cutter", name: "Cutter", aliases: [], studyTerm: "Cutter" },
  { id: "deep", name: "Deep", aliases: [], studyTerm: "Deep" },
  { id: "delay", name: "Delay", aliases: [], side: "offense", studyTerm: "Delay", gameTerm: "Delay", status: "source-supported", sources: [AD, FIBA] },
  { id: "denial", name: "Denial", aliases: [], side: "defense", studyTerm: "Denial", gameTerm: "Denial", diagram: "denial", sources: [FIBA] },
  { id: "dho", name: "DHO", aliases: ["Dribble Hand-Off"], side: "offense", studyTerm: "DHO (Dribble Hand-Off)", gameTerm: "DHO", diagram: "dho", sources: [AD] },
  { id: "dig", name: "Dig", aliases: [], side: "defense", studyTerm: "Dig", gameTerm: "Dig", sources: [BD] },
  { id: "dive", name: "Dive", aliases: [], studyTerm: "Dive" },
  { id: "double-drag", name: "Double Drag", aliases: [], side: "offense", studyTerm: "Double Drag", gameTerm: "Double Drag", diagram: "doubleDrag", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "double-gap", name: "Double Gap", aliases: [], side: "offense", studyTerm: "Double Gap", gameTerm: "Double Gap" },
  { id: "double-screen", name: "Double Screen", aliases: [], side: "offense", studyTerm: "Double Screen", gameTerm: "Double Screen", sources: [FIBA] },
  { id: "double-team", name: "Double Team", aliases: [], side: "defense", studyTerm: "Double Team", gameTerm: "Double Team", sources: [FIBA] },
  // Coach T, 2026-11-29: you can Down a pick and roll, which is like Ice. And a down screen is not
  // always a pindown. So Down, Down Screen and Pindown are three concepts, not one.
  { id: "down", name: "Down", aliases: [], side: "defense", studyTerm: "Down", diagram: "ice", sources: [AD], related: ["ice", "down-screen"] },
  { id: "down-screen", name: "Down Screen", aliases: [], side: "offense", studyTerm: "Down Screen", diagram: "pindown", status: "source-supported", sources: [AD, FIBA], related: ["pindown"] },
  { id: "drag", name: "Drag", aliases: ["Drag Screen"], side: "offense", studyTerm: "Drag", gameTerm: "Drag Screen", status: "source-supported", sources: [BD, FIBA] },
  { id: "drift", name: "Drift", aliases: [], side: "offense", studyTerm: "Drift", gameTerm: "Drift", diagram: "drift", status: "source-supported", sources: [AD, FIBA] },
  { id: "drive", name: "Drive", aliases: [], side: "offense", studyTerm: "Drive", gameTerm: "Drive", diagram: "drive", sources: [FIBA] },
  { id: "drop", name: "Drop", aliases: [], side: "defense", studyTerm: "Drop", gameTerm: "Drop", diagram: "drop", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "duck-in", name: "Duck In", aliases: [], side: "offense", studyTerm: "Duck In", gameTerm: "Duck In", status: "source-supported", sources: [AD, FIBA] },
  { id: "dunker-spot", name: "Dunker Spot", aliases: ["Short Corner"], side: "offense", studyTerm: "Dunker Spot (Short Corner)", gameTerm: "Dunker Spot", diagram: "dunkerSpot", status: "source-supported", sources: [BD, FIBA] },
  { id: "early", name: "Early", aliases: [], side: "offense", studyTerm: "Early", gameTerm: "Early" },
  { id: "elbow", name: "Elbow", aliases: [], side: "offense", studyTerm: "Elbow", gameTerm: "Elbow", diagram: "elbow", sources: [FIBA] },
  { id: "elevator", name: "Elevator", aliases: ["Gate"], side: "offense", studyTerm: "Elevator (Gate)", gameTerm: "Elevator", diagram: "elevator", status: "source-supported", sources: [AD, FIBA] },
  { id: "empty", name: "Empty", aliases: ["Empty Corner"], side: "offense", studyTerm: "Empty", gameTerm: "Empty Corner", sources: [AD] },
  // Coach T, 2026-11-29: even front and odd front name a zone defense by how many defenders are up top.
  { id: "even-front", name: "Even Front", aliases: [], side: "defense", studyTerm: "Even Front", related: ["odd-front"] },
  { id: "exchange", name: "Exchange", aliases: [], side: "offense", studyTerm: "Exchange", gameTerm: "Exchange", sources: [AD] },
  { id: "extra-pass", name: "Extra Pass", aliases: [], side: "offense", studyTerm: "Extra Pass", gameTerm: "Extra Pass", diagram: "extraPass", sources: [FIBA] },
  { id: "fake", name: "Fake", aliases: [], side: "offense", studyTerm: "Fake", gameTerm: "Fake" },
  { id: "fill", name: "Fill", aliases: [], side: "offense", studyTerm: "Fill", gameTerm: "Fill", sources: [AD] },
  { id: "first-action", name: "First Action", aliases: [], side: "offense", studyTerm: "First Action", gameTerm: "First Action" },
  { id: "five-out", name: "Five-Out", aliases: [], side: "offense", studyTerm: "Five-Out", gameTerm: "Five-Out", diagram: "fiveOut" },
  { id: "flare", name: "Flare", aliases: ["Fade"], side: "offense", studyTerm: "Flare (Fade)", gameTerm: "Flare", diagram: "flare", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "flash", name: "Flash", aliases: [], side: "offense", studyTerm: "Flash", gameTerm: "Flash", sources: [FIBA] },
  { id: "flex", name: "Flex", aliases: [], side: "offense", studyTerm: "Flex", gameTerm: "Flex", play: "flex", status: "source-supported", sources: [AD, FIBA] },
  { id: "float", name: "Float", aliases: [], side: "offense", studyTerm: "Float", gameTerm: "Float" },
  { id: "flow", name: "Flow", aliases: [], side: "offense", studyTerm: "Flow", gameTerm: "Flow" },
  { id: "forty-five-cut", name: "Forty-Five Cut", aliases: ["45 Cut"], side: "offense", studyTerm: "Forty-Five Cut (45 Cut)", gameTerm: "45 Cut", diagram: "cut45", sources: [AD] },
  { id: "front", name: "Front", aliases: [], side: "defense", studyTerm: "Front", gameTerm: "Front", sources: [FIBA] },
  { id: "gap", name: "Gap", aliases: [], side: "offense", studyTerm: "Gap", gameTerm: "Gap", sources: [AD] },
  { id: "ghost", name: "Ghost", aliases: ["Ghost Screen"], side: "offense", studyTerm: "Ghost (Ghost Screen)", gameTerm: "Ghost", diagram: "ghost", status: "source-supported", sources: [AD, FIBA] },
  { id: "give-and-go", name: "Give-and-Go", aliases: [], side: "offense", studyTerm: "Give-and-Go", gameTerm: "Give-and-Go", diagram: "giveAndGo", sources: [FIBA] },
  { id: "gortat-screen", name: "Gortat Screen", aliases: [], side: "offense", studyTerm: "Gortat Screen", gameTerm: "Gortat Screen", diagram: "gortat", status: "source-supported", sources: [AD, FIBA] },
  { id: "guard", name: "Guard", aliases: [], studyTerm: "Guard", sources: [FIBA] },
  { id: "guard-your-yard", name: "Guard Your Yard", aliases: [], side: "defense", studyTerm: "Guard Your Yard", gameTerm: "Guard Your Yard" },
  { id: "hammer", name: "Hammer", aliases: [], side: "offense", studyTerm: "Hammer", gameTerm: "Hammer", diagram: "hammer", status: "source-supported", sources: [AD, FIBA] },
  { id: "hedge", name: "Hedge", aliases: ["Show"], side: "defense", studyTerm: "Hedge (Show)", gameTerm: "Hedge", diagram: "hedge", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "help", name: "Help", aliases: [], side: "defense", studyTerm: "Help", gameTerm: "Help", diagram: "help" },
  { id: "high", name: "High", aliases: [], studyTerm: "High", sources: [FIBA] },
  { id: "hook-pass", name: "Hook Pass", aliases: [], side: "offense", studyTerm: "Hook Pass", gameTerm: "Hook Pass" },
  { id: "horns", name: "Horns", aliases: [], side: "offense", studyTerm: "Horns", gameTerm: "Horns", diagram: "horns", status: "source-supported", sources: [AD, BD] },
  { id: "ice", name: "Ice", aliases: [], side: "defense", studyTerm: "Ice", gameTerm: "Ice", diagram: "ice", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "inside", name: "Inside", aliases: [], studyTerm: "Inside" },
  { id: "isolation", name: "Isolation", aliases: ["Iso"], side: "offense", studyTerm: "Isolation (Iso)", gameTerm: "Isolation", diagram: "isolation", sources: [FIBA] },
  { id: "iverson", name: "Iverson", aliases: ["Iverson Cut"], side: "offense", studyTerm: "Iverson (Iverson Cut)", gameTerm: "Iverson Cut", play: "iverson-curl", status: "source-supported", sources: [AD, FIBA] },
  // Ball screen types added 2026-11-30 from the Action Dictionary's "every type of ballscreen"
  // page, at Coach T's request. Only Snake and Rescreen have a second source. The rest are
  // drafts with one source, waiting on a second source or Coach T.
  { id: "flat-pick-and-roll", name: "Flat Pick and Roll", aliases: [], side: "offense", studyTerm: "Flat Pick and Roll", play: "flat-pnr", sources: [AD], related: ["ball-screen"] },
  { id: "snug", name: "Snug", aliases: ["Logo"], side: "offense", studyTerm: "Snug (Logo)", play: "snug-pnr", sources: [AD], related: ["ball-screen", "roll"] },
  { id: "spain-leak", name: "Spain Leak", aliases: [], side: "offense", studyTerm: "Spain Leak", play: "spain-leak", sources: [AD], related: ["spain"] },
  { id: "short-action", name: "Short", aliases: ["Short Action"], side: "offense", studyTerm: "Short (Short Action)", play: "short-action", sources: [AD], related: ["blitz", "short-roll"] },
  { id: "wedge-roll", name: "Wedge Roll", aliases: [], side: "offense", studyTerm: "Wedge Roll", play: "wedge-roll", sources: [AD], related: ["wedge", "ram"] },
  { id: "elbow-get", name: "Elbow Get", aliases: [], side: "offense", studyTerm: "Elbow Get", play: "elbow-get", sources: [AD], related: ["horns", "ball-screen"] },
  { id: "flip", name: "Flip", aliases: [], side: "offense", studyTerm: "Flip", sources: [AD], related: ["ball-screen", "ice"] },
  { id: "hawk", name: "Hawk", aliases: [], side: "offense", studyTerm: "Hawk", play: "hawk", sources: [AD], related: ["ucla", "ball-screen"] },
  { id: "horns-flare", name: "Horns Flare", aliases: [], side: "offense", studyTerm: "Horns Flare", play: "horns-flare", sources: [BD], related: ["horns", "flare"] },
  { id: "inverted-pick-and-roll", name: "Inverted Pick and Roll", aliases: [], side: "offense", studyTerm: "Inverted Pick and Roll", play: "inverted-pnr", sources: [AD], related: ["ball-screen"] },
  { id: "nash", name: "Nash", aliases: [], side: "offense", studyTerm: "Nash", play: "nash", sources: [AD], related: ["empty", "pistol"] },
  { id: "rescreen", name: "Rescreen", aliases: ["Re-screen"], side: "offense", studyTerm: "Rescreen (Re-screen)", gameTerm: "Rescreen", diagram: "rescreen", status: "source-supported", sources: [AD, BD], related: ["under", "twist"] },
  { id: "roll-and-replace", name: "Roll and Replace", aliases: [], side: "offense", studyTerm: "Roll and Replace", play: "roll-and-replace", sources: [BD, AD], related: ["roll", "shake"] },
  { id: "snake", name: "Snake", aliases: [], side: "offense", studyTerm: "Snake", gameTerm: "Snake", diagram: "snake", status: "source-supported", sources: [AD, BD], related: ["drop", "jail"] },
  { id: "spread-pick-and-roll", name: "Spread Pick and Roll", aliases: [], side: "offense", studyTerm: "Spread Pick and Roll", diagram: "spreadPnr", sources: [AD], related: ["ball-screen", "angle"] },
  // Coach T, 2026-11-30: "putting the defender behind you and keeping him there on pick and roll."
  // The Action Dictionary lists it under Hostage Dribble, "aka putting the defender in jail".
  { id: "jail", name: "Jail", aliases: ["Hostage Dribble"], side: "offense", studyTerm: "Jail (Hostage Dribble)", gameTerm: "Jail", status: "source-supported", sources: [AD, BRK], related: ["drop", "ball-screen", "snake"],
    // Coach T, 2026-11-30: "it is not a fast move, it is methodical."
    cues: ["Slow down. This is a patient move, not a fast one.", "Stay in front of your defender. Feel him on your back and keep him there.", "Make the big choose. If he stays back, take the floater or the pull-up. If he comes up, find the roller.", "If you speed up, you let your defender out of jail."] },
  { id: "jam", name: "Jam", aliases: [], studyTerm: "Jam", sources: [FIBA] },
  { id: "kick", name: "Kick", aliases: [], side: "offense", studyTerm: "Kick", gameTerm: "Kick", diagram: "kick" },
  { id: "knife", name: "Knife", aliases: [], side: "offense", studyTerm: "Knife", gameTerm: "Knife" },
  { id: "late-clock", name: "Late Clock", aliases: [], side: "offense", studyTerm: "Late Clock", gameTerm: "Late Clock" },
  { id: "load", name: "Load", aliases: [], side: "defense", studyTerm: "Load", gameTerm: "Load" },
  { id: "lob", name: "Lob", aliases: [], side: "offense", studyTerm: "Lob", gameTerm: "Lob", diagram: "lob" },
  // Coach T, 2026-11-29: Loop, Knife and X-Cut are terms he uses. No published source lists them.
  { id: "loop", name: "Loop", aliases: [], side: "offense", studyTerm: "Loop", gameTerm: "Loop" },
  { id: "low", name: "Low", aliases: [], studyTerm: "Low", sources: [FIBA] },
  { id: "low-drop", name: "Low Drop", aliases: ["Deep Drop"], side: "defense", studyTerm: "Low Drop", gameTerm: "Low Drop", diagram: "lowDrop", sources: [BD] },
  { id: "low-man", name: "Low Man", aliases: [], side: "defense", studyTerm: "Low Man", gameTerm: "Low Man", sources: [AD] },
  { id: "miami", name: "Miami", aliases: [], side: "offense", studyTerm: "Miami", gameTerm: "Miami", play: "miami", sources: [AD] },
  { id: "middle", name: "Middle", aliases: [], side: "offense", studyTerm: "Middle", gameTerm: "Middle" },
  { id: "mismatch", name: "Mismatch", aliases: [], side: "offense", studyTerm: "Mismatch", gameTerm: "Mismatch", sources: [FIBA] },
  { id: "motion", name: "Motion", aliases: [], side: "offense", studyTerm: "Motion", gameTerm: "Motion" },
  { id: "nail", name: "Nail", aliases: [], side: "defense", studyTerm: "Nail", gameTerm: "Nail", diagram: "nail", status: "source-supported", sources: [BD, FIBA] },
  { id: "north-south", name: "North-South", aliases: [], side: "offense", studyTerm: "North-South", gameTerm: "North-South" },
  { id: "odd-front", name: "Odd Front", aliases: [], side: "defense", studyTerm: "Odd Front", related: ["even-front"] },
  { id: "off-ball", name: "Off-Ball", aliases: [], side: "defense", studyTerm: "Off-Ball", gameTerm: "Off-Ball" },
  { id: "oklahoma", name: "Oklahoma", aliases: [], studyTerm: "Oklahoma", play: "oklahoma", sources: [AD] },
  { id: "on-ball", name: "On-Ball", aliases: [], side: "defense", studyTerm: "On-Ball", gameTerm: "On-Ball", sources: [FIBA] },
  { id: "outlet", name: "Outlet", aliases: [], side: "offense", studyTerm: "Outlet", gameTerm: "Outlet", sources: [FIBA] },
  { id: "over", name: "Over", aliases: [], side: "defense", studyTerm: "Over", gameTerm: "Over", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "paint-touch", name: "Paint Touch", aliases: [], side: "offense", studyTerm: "Paint Touch", gameTerm: "Paint Touch" },
  { id: "peel-switch", name: "Peel Switch", aliases: [], side: "defense", studyTerm: "Peel Switch", gameTerm: "Peel Switch", status: "source-supported", sources: [AD, FIBA] },
  { id: "pick-and-pop", name: "Pick-and-Pop", aliases: [], studyTerm: "Pick-and-Pop", diagram: "pop", sources: [FIBA] },
  { id: "pick-and-roll", name: "Pick-and-Roll", aliases: ["PnR"], studyTerm: "Pick-and-Roll (PnR)", diagram: "roll", sources: [FIBA] },
  { id: "pick-up-point", name: "Pick Up Point", aliases: [], side: "defense", studyTerm: "Pick Up Point", gameTerm: "Pick Up Point" },
  { id: "pinch-post", name: "Pinch Post", aliases: [], studyTerm: "Pinch Post", status: "source-supported", sources: [AD, FIBA] },
  { id: "pindown", name: "Pindown", aliases: [], side: "offense", studyTerm: "Pindown", gameTerm: "Pindown", diagram: "pindown", status: "source-supported", sources: [AD, BD, FIBA], related: ["down-screen"] },
  { id: "pistol", name: "Pistol", aliases: [], side: "offense", studyTerm: "Pistol", gameTerm: "Pistol", status: "source-supported", sources: [AD, FIBA] },
  { id: "pivot", name: "Pivot", aliases: [], side: "offense", studyTerm: "Pivot", gameTerm: "Pivot", sources: [FIBA] },
  { id: "pocket-pass", name: "Pocket Pass", aliases: [], side: "offense", studyTerm: "Pocket Pass", gameTerm: "Pocket Pass", diagram: "pocketPass", sources: [FIBA] },
  { id: "pop", name: "Pop", aliases: [], side: "offense", studyTerm: "Pop", gameTerm: "Pop", diagram: "pop" },
  { id: "post", name: "Post", aliases: ["Post-Up"], side: "offense", studyTerm: "Post (Post-Up)", gameTerm: "Post", diagram: "post", sources: [FIBA] },
  { id: "post-double", name: "Post Double", aliases: ["Double Down"], side: "defense", studyTerm: "Post Double", gameTerm: "Post Double", sources: [FIBA] },
  { id: "pull-up", name: "Pull-Up", aliases: [], side: "offense", studyTerm: "Pull-Up", gameTerm: "Pull-Up", sources: [FIBA] },
  { id: "punch", name: "Punch", aliases: [], studyTerm: "Punch", sources: [BD] },
  { id: "quick", name: "Quick", aliases: [], studyTerm: "Quick", sources: [FIBA] },
  { id: "ram", name: "Ram", aliases: ["Ram Screen"], side: "offense", studyTerm: "Ram (Ram Screen)", gameTerm: "Ram", play: "ram", status: "source-supported", sources: [AD, FIBA] },
  { id: "read", name: "Read", aliases: [], side: "offense", studyTerm: "Read", gameTerm: "Read" },
  { id: "rejection", name: "Rejection", aliases: [], side: "offense", studyTerm: "Rejection", gameTerm: "Rejection", status: "source-supported", sources: [AD, FIBA] },
  { id: "relocate", name: "Relocate", aliases: [], side: "offense", studyTerm: "Relocate", gameTerm: "Relocate" },
  { id: "reverse", name: "Reverse", aliases: [], studyTerm: "Reverse", sources: [FIBA] },
  { id: "rip", name: "Rip", aliases: [], studyTerm: "Rip", status: "source-supported", sources: [AD, FIBA] },
  { id: "rip-through", name: "Rip Through", aliases: [], side: "offense", studyTerm: "Rip Through", gameTerm: "Rip Through", sources: [FIBA] },
  { id: "roll", name: "Roll", aliases: [], side: "offense", studyTerm: "Roll", gameTerm: "Roll", diagram: "roll" },
  { id: "scram-switch", name: "Scram Switch", aliases: [], side: "defense", studyTerm: "Scram Switch", gameTerm: "Scram Switch", sources: [AD] },
  { id: "screen", name: "Screen", aliases: ["Pick"], side: "offense", studyTerm: "Screen", gameTerm: "Screen", diagram: "screen", sources: [FIBA] },
  { id: "screen-angle", name: "Screen Angle", aliases: [], side: "offense", studyTerm: "Screen Angle", gameTerm: "Screen Angle" },
  { id: "second-action", name: "Second Action", aliases: [], side: "offense", studyTerm: "Second Action", gameTerm: "Second Action" },
  { id: "shake", name: "Shake", aliases: [], side: "offense", studyTerm: "Shake", gameTerm: "Shake", diagram: "shake", status: "source-supported", sources: [BD, FIBA] },
  { id: "short-roll", name: "Short Roll", aliases: [], side: "offense", studyTerm: "Short Roll", gameTerm: "Short Roll", diagram: "shortRoll", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "shuffle", name: "Shuffle", aliases: [], studyTerm: "Shuffle", status: "source-supported", sources: [AD, FIBA] },
  { id: "side", name: "Side", aliases: [], studyTerm: "Side" },
  { id: "single-gap", name: "Single Gap", aliases: [], side: "offense", studyTerm: "Single Gap", gameTerm: "Single Gap" },
  { id: "skip-pass", name: "Skip Pass", aliases: [], side: "offense", studyTerm: "Skip Pass", gameTerm: "Skip Pass", diagram: "skipPass", sources: [FIBA] },
  { id: "slip", name: "Slip", aliases: ["Slip Screen"], side: "offense", studyTerm: "Slip (Slip Screen)", gameTerm: "Slip", diagram: "slip", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "slob", name: "SLOB", aliases: ["SOB"], side: "offense", studyTerm: "SLOB", gameTerm: "SLOB", sources: [AD] },
  { id: "slot", name: "Slot", aliases: [], side: "offense", studyTerm: "Slot", gameTerm: "Slot", diagram: "slot", status: "source-supported", sources: [BD, FIBA] },
  { id: "spain", name: "Spain", aliases: ["Spain PnR"], side: "offense", studyTerm: "Spain (Spain PnR)", gameTerm: "Spain", diagram: "spain", status: "source-supported", sources: [AD, FIBA] },
  { id: "specials", name: "Specials", aliases: [], studyTerm: "Specials", sources: [FIBA] },
  { id: "stack", name: "Stack", aliases: [], studyTerm: "Stack", sources: [FIBA] },
  { id: "stagger", name: "Stagger", aliases: [], side: "offense", studyTerm: "Stagger", gameTerm: "Stagger", diagram: "stagger", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "step-up", name: "Step-Up", aliases: [], studyTerm: "Step-Up", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "strongside", name: "Strongside", aliases: ["Ball Side"], side: "offense", studyTerm: "Strongside", gameTerm: "Strongside", diagram: "strongside", status: "source-supported", sources: [AD, FIBA] },
  { id: "stunt", name: "Stunt", aliases: [], side: "defense", studyTerm: "Stunt", gameTerm: "Stunt", diagram: "stunt", status: "source-supported", sources: [BD, FIBA] },
  { id: "switch", name: "Switch", aliases: [], side: "defense", studyTerm: "Switch", gameTerm: "Switch", diagram: "switch", sources: [FIBA] },
  { id: "tag", name: "Tag", aliases: [], side: "defense", studyTerm: "Tag", gameTerm: "Tag", diagram: "tag", status: "source-supported", sources: [BD, FIBA] },
  { id: "through", name: "Through", aliases: ["Thru"], studyTerm: "Through (Thru)" },
  { id: "top-lock", name: "Top-lock", aliases: ["Top Lock"], side: "defense", studyTerm: "Top-lock", gameTerm: "Top-lock", diagram: "topLock", sources: [BD] },
  { id: "triple-gap", name: "Triple Gap", aliases: [], side: "offense", studyTerm: "Triple Gap", gameTerm: "Triple Gap" },
  { id: "twist", name: "Twist", aliases: [], studyTerm: "Twist", play: "horns-twist", status: "source-supported", sources: [BD, FIBA] },
  { id: "ucla", name: "UCLA", aliases: ["UCLA Cut"], side: "offense", studyTerm: "UCLA", gameTerm: "UCLA Cut", play: "ucla-cut", status: "source-supported", sources: [AD, FIBA] },
  { id: "under", name: "Under", aliases: [], side: "defense", studyTerm: "Under", gameTerm: "Under", status: "source-supported", sources: [AD, BD] },
  { id: "up", name: "Up Screen", aliases: ["Up"], studyTerm: "Up Screen", sources: [FIBA] },
  { id: "veer", name: "Veer", aliases: [], side: "offense", studyTerm: "Veer", gameTerm: "Veer", play: "veer", status: "source-supported", sources: [AD, FIBA] },
  { id: "weak", name: "Weak", aliases: [], side: "defense", studyTerm: "Weak", gameTerm: "Weak", status: "source-supported", sources: [AD, BD, FIBA] },
  { id: "weakside", name: "Weakside", aliases: ["Help Side"], side: "defense", studyTerm: "Weakside", gameTerm: "Weakside", diagram: "weakside", status: "source-supported", sources: [AD, FIBA] },
  { id: "weakside-i", name: "Weakside I", aliases: [], side: "defense", studyTerm: "Weakside I", gameTerm: "Weakside I", sources: [AD] },
  { id: "wedge", name: "Wedge", aliases: [], side: "offense", studyTerm: "Wedge", gameTerm: "Wedge", sources: [AD] },
  { id: "wide", name: "Wide", aliases: [], studyTerm: "Wide", status: "source-supported", sources: [AD, FIBA] },
  { id: "wing", name: "Wing", aliases: [], side: "offense", studyTerm: "Wing", gameTerm: "Wing", diagram: "wing", sources: [FIBA] },
  { id: "x-cut", name: "X-Cut", aliases: [], side: "offense", studyTerm: "X-Cut", gameTerm: "X-Cut" },
  { id: "x-out", name: "X-Out", aliases: [], side: "defense", studyTerm: "X-Out", gameTerm: "X-Out", sources: [BD] },
  { id: "zipper", name: "Zipper", aliases: [], side: "offense", studyTerm: "Zipper", gameTerm: "Zipper", diagram: "zipper", status: "source-supported", sources: [AD, FIBA] },
  { id: "zoom", name: "Zoom", aliases: [], side: "offense", studyTerm: "Zoom", gameTerm: "Zoom", play: "zoom", status: "source-supported", sources: [AD, FIBA] },
];

// Checked once when the module loads, so a bad record fails the build and the tests.
export const concepts: Concept[] = z.array(conceptSchema).parse(data);

const norm = (s: string) => s.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();

const byId = new Map(concepts.map((c) => [c.id, c]));
const byName = new Map<string, Concept>();
for (const c of concepts) {
  for (const n of [c.name, ...c.aliases, c.studyTerm, c.gameTerm]) if (n) byName.set(norm(n), c);
}

export const conceptById = (id: string): Concept | null => byId.get(id) ?? null;
// Find a concept by any name it goes by: the universal name, an alias, or how a file spells it.
export const conceptFor = (term: string): Concept | null => byName.get(norm(term)) ?? null;
