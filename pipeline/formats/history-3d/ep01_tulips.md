# History-3D ep1: Tulip Mania (final 50s)

**Title:** This Flower Cost as Much as a House
**Hook (0-3s):** a single striped tulip on a plinth next to a tiny canal house, same size. Word on screen at frame 0: "1 FLOWER = 1 HOUSE?"

## 1. Timed VO script (final, as rendered: 50.0s, 111 words, voice bm_fable @1.05)
| Start | VO | Top text |
|---|---|---|
| 00:00.0 | This flower once cost as much as a house. | 1 FLOWER = 1 HOUSE? |
| 00:03.0 | The Dutch Republic, the sixteen-thirties. | 1630s |
| 00:05.6 | Tulips were the hottest luxury in town. |  |
| 00:08.3 | The rarest ones had wild flame stripes. |  |
| 00:11.3 | We now know a virus caused them. |  |
| 00:13.6 | Soon, people traded bulbs they'd never seen. |  |
| 00:16.8 | Contracts changed hands in taverns, again and again. | [1, 9, ' TRADES'] |
| 00:20.3 | The bulbs were still in the ground. |  |
| 00:22.5 | And prices climbed, every week. | [1, 10, '', 'WEEK '] |
| 00:25.0 | Then, February sixteen thirty-seven. An auction in Haarlem. | FEB 1637 |
| 00:29.1 | The buyers didn't show up. |  |
| 00:31.1 | Nobody wanted to pay. | [100, 5, '%', 'PRICE '] |
| 00:33.0 | Contracts worth fortunes became paper. |  |
| 00:36.0 | But here's the twist. |  |
| 00:37.5 | Historians checked the records. Almost no one went bankrupt. | BANKRUPTCIES: ALMOST NONE |
| 00:41.6 | The panic mostly came from pamphlets and sermons. |  |
| 00:44.9 | So... was Tulip Mania even real? | REAL OR MYTH? |

Sources: Anne Goldgar, *Tulipmania: Money, Honor, and Knowledge in the Dutch Golden Age* (2007); Britannica "Tulip mania"; Smithsonian Magazine "There Never Was a Real Tulip Fever" (2018). Prices are "reportedly"/"as much as" (contemporary accounts compare a Semper Augustus bulb with a canal house).

## 2. Storyboard
| # | Time | 3D scene | Camera | Callouts / counters | Bold caption (gold words) |
|---|---|---|---|---|---|
| 1 | 0-3 | Striped tulip (burgundy/white) on beige plinth; toy canal house same height beside it; scale-balance tips level | Fast push-in from wide | Top: `1 FLOWER = 1 HOUSE?` · callouts `SEMPER AUGUSTUS`, `CANAL HOUSE` | This flower once cost as much as a *house* |
| 2 | 3-8 | Rows of toy tulips on a topographic Dutch map (flat green, blue canals, cone trees) | Pan across rows | Top: `1630s` · callout `DUTCH REPUBLIC` | the hottest *luxury* |
| 3 | 8-12 | Macro of one bulb; stripes "paint" onto petals; small virus icosphere particles orbit | Orbit macro, shallow DOF | callout `TULIP BREAKING VIRUS` | wild *flame stripes*, caused by a *virus* |
| 4 | 13-18 | Tavern table; faceless cylinder traders slide paper contracts to each other in a loop; bulbs underground below table (cutaway soil) | Side dolly | Top counter `TRADES: 1 → 9` · callout `BULB STILL IN THE GROUND` | bulbs they had *never seen* |
| 5 | 18-24 | Bar chart of gold coins stacking higher each "week" (rigid-body coins dropping) | Tilt up with the stack | Top: `WEEK 1 → WEEK 10` | Prices *climbed every week* |
| 6 | 25-32 | Auction room in Haarlem: auctioneer cylinder at podium, rows of empty chairs | Slow push toward empty chairs | Top: `FEB 1637` · callouts `HAARLEM`, `NO BUYERS` | buyers *did not show up* |
| 7 | 32-38 | Coin stack topples (rigid body), contracts float down like leaves | Crash zoom then hold | Top counter `PRICE 100% → 5%` | *Nobody* wanted to pay |
| 8 | 38-44 | Zoom out to the map; trading houses go grey one by one | Pull back to map | callout `TRADE FROZEN` | the trade *froze* |
| 9 | 45-50 | Archive: stack of record books open; magnifying glass passes over | Top-down slide | Top: `BANKRUPTCIES FOUND: ~0` | almost no one went *bankrupt* |
| 10 | 50-56 | Printing press stamps pamphlets that fly out; tulip back on plinth, spinning | Orbit, end on tulip | Top: `1637 → TODAY` | So... was Tulip Mania *even real?* |

## 3. Blender notes (Cycles CPU, 540x960 @15fps, upscaled; toy3d engine)
- **Modeling:** all primitives, flat-shaded low-poly. Tulip = 6 scaled cone petals around a cylinder stem; stripes via a second burgundy material on alternating faces. People = cylinder body + sphere head + cone hat, no faces. Canal house = cube + prism roof with stepped gable (3 stacked cubes). Map = plane with displaced edges, cone trees, flat blue strips for canals.
- **Materials:** matte plastic (roughness 0.5-0.7), palette gold / burgundy / beige / olive / deep blue; coins metallic gold 0.3 roughness.
- **Lighting:** toy3d studio rig (key area light + rim), warm world; DOF f/2.8 on macro shots 3 and 9.
- **Simulation:** rigid-body coins (scene 5 stacking, scene 7 topple), passive floor; contracts as thin planes with keyframed fall + rotation.
- **Render estimate:** ~810 frames at ~4s each = about 55 min on CPU.
