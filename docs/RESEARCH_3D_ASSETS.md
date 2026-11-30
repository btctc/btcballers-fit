# 3D: free assets and what it would take

Research only. No 3D work is scheduled until the 2D pilot is finished. Checked 2026-11-29.

## Where the first try stands

Built and switched off (`SHOW_3D = false` in `PnrLab.tsx`). Positions, timing, cameras and tap
targets work and match the 2D court. Players are pills. Coach T: not good enough. About 4 of 10.

## What 3D is for

Not a sales demo. It should teach what 2D cannot: what the ballhandler actually sees, passing
windows, how a defender's body is turned, screen angles, closeouts.

## Assets looked at

| Asset | What it is | Cost | License, as the page states it | Open question |
| --- | --- | --- | --- | --- |
| Anderson Rohr, Free mocap pack 09: Basketball | 23 basketball motions, FBX, 60 fps. Dribbles, passes, defense, layups, jump shots. Rokoko, iClone and UE5 Manny skeletons. | $0 minimum | Free for personal and commercial projects. No reselling or repackaging the pack as a standalone product. | The page says nothing about websites. On the web, anyone can pull the animation files out of the browser. Ask the creator in writing before shipping. |
| Quaternius Universal Animation Library | 120+ general animations on one humanoid rig. FBX, GLB, Blend. | Part free, full kit paid | CC0 | Only the free part is usable under our no-cost rule. No basketball moves. Cleanest license for the web. |
| Quaternius Universal Base Characters | Rigged base bodies | Not checked yet | Not checked yet | Check before use. |
| Adobe Mixamo | Auto-rigging and a large animation library | Free with an Adobe account | Royalty free for commercial projects. Raw character and animation files may not be distributed. | Same web problem as the mocap pack. Needs an account, which is Coach T's call. |
| Mesh2Motion | Open source rigging tool in the browser | Free | Not checked yet | Check the license of its bundled animations. |
| Poly Haven | Textures and lighting | Free | CC0 per the outside review. Not checked by me yet. | Texture size on phones. |
| Blender | Fit animations to our players, add jerseys and numbers, export GLB | Free | GPL for the program. Files made with it are ours. | Runs on Coach T's Mac or in the build container, not in the app. |

Sources:
- https://andersonrohr.gumroad.com/l/mocap_pack9
- https://quaternius.com/packs/universalanimationlibrary.html
- https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775

## The hard parts that free assets do not solve

1. **Our players move where the play data says.** Mocap moves where the actor moved. The animation has to follow our positions, not the other way round, without feet sliding.
2. **Fitting animations to one skeleton** (retargeting) so every clip works on every player.
3. **Blending** between run, slide, stance, screen, pass and shot so it does not snap.
4. **The ball in the hand** during a dribble, a pass and a shot.
5. **Body direction.** The play data has positions but not which way a player faces. That has to be added to the shared data so 2D and 3D both use it.
6. **Phones.** Ten animated players is a real load on a cheap phone.

## Recommended path when we come back to it

1. Get written permission for web use of the basketball mocap pack. If the answer is no, use CC0 animations plus hand-tuned basketball poses.
2. One CC0 base body, dressed and numbered in Blender by script. One file reused for all ten players.
3. Add facing direction to the possession data and test it against the 2D court.
4. Build one player doing one thing well (defensive slide into a closeout) and judge that on a real phone before building the rest.
5. Show Coach T moving video, not screenshots. Nothing goes on the site under an 8.

Rules: assets live inside the app, no outside services at run time, every asset listed with its
license in `DEPENDENCY_LICENSES.md`, no real players, no league marks, no ripped game models.
