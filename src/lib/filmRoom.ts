import { assignmentsOf } from "@/lib/decisions";
import { playDrills } from "@/lib/decisionLibrary";
import { categories, plays } from "@/lib/plays";

export const filmShelf = plays.flatMap((play) => {
  const drill = playDrills.find((item) => item.id === play.id);
  if (!drill?.possessions.length) return [];
  return [{
    id: drill.id, name: drill.name, category: play.category, group: categories[play.category].name,
    actions: play.actions, goal: play.goal, reads: drill.possessions.length, roles: assignmentsOf(drill).length,
    mode: drill.possessions.every((item) => item.mode === "guided") ? "Guided practice" : "Court reads",
  }];
});

export { filmPlayHref } from "@/lib/appRoutes";
