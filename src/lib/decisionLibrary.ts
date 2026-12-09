// Every play and practice game, as drills for the shared decision engine.
//
// Iverson Curl is authored role by role (src/lib/iversonCurl.ts). Every other play is brought in
// from what it already has: its own timeline (toStage) and its authored coverage reads. Each
// read becomes one possession. The court freezes where the play's reads start, the player with
// the ball decides, and the right read runs the play's own steps for that coverage. A wrong
// read has no authored consequence yet, so none is shown. docs/DECISION_ENGINE_ROLLOUT.md
// lists what each play still needs.
import { holderAt, type Choice, type Drill, type Possession } from "@/lib/decisions";
import { iversonCurl, IVERSON_ROLES } from "@/lib/iversonCurl";
import { plays, stepsFor, toStage, UNREVIEWED_PLAYS, type Play } from "@/lib/plays";
import { possessions as threeOnThreePossessions } from "@/lib/threeOnThree";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const lower = (s: string) => `${s.charAt(0).toLowerCase()}${s.slice(1)}`;
// The question is always for the player holding the ball at the freeze. Some reads are written
// as what the player coming to the ball does ("Turn the corner and attack"). From the ball
// holder's seat that read starts with getting the ball there, so the choice says so.
function forHolder(play: Play, k: number, holder: string): string {
  const open = play.reads!.options[k].open;
  const to = stepsFor(play, k).slice(play.reads!.from).find((s) => s.pass)?.pass;
  return to && to !== holder && !/\d/.test(open) ? `Get it to ${to}: ${lower(open)}` : open;
}

export function drillFromPlay(play: Play): Drill {
  const reads = play.reads;
  if (!reads) return { id: play.id, name: play.name, possessions: [] };
  const possessions: Possession[] = reads.options.map((option, i) => {
    const stage = toStage(play, i);
    const freezeAt = reads.from / stepsFor(play, i).length;
    const actor = holderAt(stage, freezeAt);
    const opens = [...new Set(reads.options.map((o) => o.open))];
    const choices: Choice[] = opens.map((open, k) => {
      const mine = open === option.open;
      const other = reads.options.find((o) => o.open === open)!;
      const label = forHolder(play, reads.options.indexOf(other), actor);
      return {
        id: `${play.id}:${i}:${k}`,
        label,
        best: mine,
        result: mine ? option.open : "Not this time",
        why: mine ? `${option.see}. That leaves: ${option.open.charAt(0).toLowerCase()}${option.open.slice(1)}.` : `That is the read when this happens: ${other.see.charAt(0).toLowerCase()}${other.see.slice(1)}. Here: ${option.see.charAt(0).toLowerCase()}${option.see.slice(1)}.`,
      };
    });
    return {
      id: `${play.id}:read-${i}`,
      play: play.id,
      playName: play.name,
      action: slug(play.actions[play.actions.length - 1] ?? play.name),
      actionName: play.actions.join(", "),
      coverage: `read-${i}`,
      coverageName: option.see,
      cueActor: actor,
      cue: option.see,
      review: UNREVIEWED_PLAYS.has(play.id) ? "Coach review required" : "Draft",
      decisions: [{ actor, role: "Has the ball", prompt: `You are ${actor} and you have the ball. What is open?`, choices }],
      frames: { kind: "timeline", stage, freezeAt, consequence: (c) => (c.best ? stage : null) },
    };
  });
  return { id: play.id, name: play.name, possessions };
}

export const playDrills: Drill[] = plays.map((p) => (p.id === iversonCurl.id ? iversonCurl : drillFromPlay(p)));
export const threeOnThreeDrill: Drill = { id: "three-on-three", name: "3v3 Lab", possessions: threeOnThreePossessions, sides: true };
export const allDrills: Drill[] = [...playDrills, threeOnThreeDrill];
export const drillFor = (id: string): Drill | undefined => allDrills.find((d) => d.id === id);
// The 3v3 seats keep the names the game already used.
const THREE_ON_THREE_SEATS: Record<string, string> = { "1": "Handler", "2": "Screener / wing", "3": "Spacer", x1: "Lead defender", x2: "Second defender", x3: "Low helper" };
export const rolesFor = (id: string): Record<string, string> => (id === iversonCurl.id ? IVERSON_ROLES : id === threeOnThreeDrill.id ? THREE_ON_THREE_SEATS : {});
export { drillHref } from "@/lib/decisions";
