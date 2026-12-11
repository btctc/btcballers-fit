// Every play and practice game, as drills for the shared decision engine.
//
// Iverson and 3v3 have their own authored freezes. Imported plays use a scored read
// only where an existing step shows the coverage before the offensive response.
import { holderAt, type Choice, type Drill, type Possession } from "@/lib/decisions";
import { ROLE_NAMES, withRoleReads } from "@/lib/roleReads";
import { iversonCurl, IVERSON_ROLES } from "@/lib/iversonCurl";
import { plays, playChoices, shotFor, stepsFor, toStage, type Play } from "@/lib/plays";
import { withBaskets } from "@/lib/baskets";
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

// Each of these branches has a coverage-only beat before the pass, pull-up, or drive.
// Keys name the authored responses so reordering the coverage options preserves the cue.
const visibleCues: Record<string, Record<string, string>> = {
  zoom: {
    "Turn the corner and attack": "x2",
    "Stop behind the handoff and shoot": "x2",
    "5 fakes the handoff, keeps it, and drives": "x5",
  },
  "cov-high-pnr": {
    "Pull up for the jumper": "x5",
    "Pass to 5 on the short roll": "x5",
    "Throw it inside to 5 against the smaller defender": "x1",
    "Shoot the three behind the screen": "x1",
  },
  "cov-side-pnr": {
    "Turn the corner to the middle": "x5",
    "Throw it back to 5 in the middle": "x1",
    "Shoot the three behind the screen": "x1",
  },
};

export function drillFromPlay(play: Play): Drill {
  const reads = play.reads;
  if (!reads) return { id: play.id, name: play.name, possessions: [] };
  const possessions: Possession[] = reads.options.map((option, i) => {
    const stage = toStage(play, i);
    const steps = stepsFor(play, i);
    const originalFreeze = reads.from / steps.length;
    const cueFreeze = (reads.from + 1) / steps.length;
    const cueStep = steps[reads.from];
    const target = visibleCues[play.id]?.[option.open];
    const actor = holderAt(stage, originalFreeze);
    const visible = target && cueFreeze < 1 && cueStep?.go?.[target] && !cueStep.pass && holderAt(stage, cueFreeze) === actor;
    // This play's counter uses the same freeze as Chalkboard across all outcomes.
    const hasCounter = reads.options.some((read) => read.counter);
    const freezeAt = visible || hasCounter ? cueFreeze : originalFreeze;
    const options = playChoices(play);
    const choices: Choice[] = options.map(({ coverage, open, counter }, k) => {
      const other = reads.options[coverage];
      const mine = coverage === i || (!counter && other.open === option.open);
      const label = counter ? open : forHolder(play, coverage, actor);
      return {
        id: `${play.id}:${i}:${k}`,
        label,
        best: mine,
        // the play runs on to its own shot: the play data names the shooter
        ...(mine ? { shot: shotFor(play, i, !!counter) } : {}),
        result: mine ? open : "Not this time",
        why: mine ? (counter ? other.counter!.why : `${option.see}. That leaves: ${open.charAt(0).toLowerCase()}${open.slice(1)}.`) : `That is the read when this happens: ${other.see.charAt(0).toLowerCase()}${other.see.slice(1)}. Here: ${option.see.charAt(0).toLowerCase()}${option.see.slice(1)}.`,
      };
    });
    const counterStage = option.counter ? toStage(play, i, true) : undefined;
    const inbounder = stage.inbounder === actor;
    const prompt = visible ? `You are ${actor} and you have the ball. What is open?` : inbounder ? "Who is open?" : "What is open?";
    return {
      id: `${play.id}:read-${i}`,
      play: play.id,
      playName: play.name,
      action: slug(play.actions[play.actions.length - 1] ?? play.name),
      actionName: play.actions.join(", "),
      coverage: `read-${i}`,
      coverageName: option.see,
      ...(visible ? { cueActor: target } : { mode: "guided" as const }),
      cue: option.see,
      review: "Draft",
      decisions: [{ actor, role: inbounder ? "Inbounder" : "Has the ball", prompt, choices }],
      frames: { kind: "timeline", stage, freezeAt, consequence: (c) => !c.best ? null : c.label === option.counter?.open ? counterStage! : stage },
    };
  });
  return { id: play.id, name: play.name, possessions };
}

export const playDrills: Drill[] = plays.map((p) => withBaskets(p.id === iversonCurl.id ? iversonCurl : withRoleReads(drillFromPlay(p))));
export const threeOnThreeDrill: Drill = withBaskets({ id: "three-on-three", name: "3 on 3 Lab", possessions: threeOnThreePossessions, sides: true });
export const allDrills: Drill[] = [...playDrills, threeOnThreeDrill];
export const drillFor = (id: string): Drill | undefined => allDrills.find((d) => d.id === id);
// The 3v3 seats keep the names the game already used.
const THREE_ON_THREE_SEATS: Record<string, string> = { "1": "Handler", "2": "Screener / wing", "3": "Spacer", x1: "Lead defender", x2: "Second defender", x3: "Low helper" };
export const rolesFor = (id: string): Record<string, string> => (id === iversonCurl.id ? IVERSON_ROLES : id === threeOnThreeDrill.id ? THREE_ON_THREE_SEATS : (ROLE_NAMES[id] ?? {}));
export { drillHref } from "@/lib/decisions";
