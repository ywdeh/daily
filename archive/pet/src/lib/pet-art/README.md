# The pet's pictures

Every piece of the pet is its own hand-painted PNG here: its body, its face in each mood,
every item in the wardrobe and the little marks around it (zz, hearts, ice). Repaint a
file, save it, and the pet changes everywhere: its room, the top bar, the wardrobe,
people's profile pictures and the tab icon. With the dev server running, it updates as you
save.

## Painting a piece

- Every file is the same canvas: **720 × 720, transparent**, with the pet in the same spot
  in each. That's what makes things fit: a hood painted over the body lines up with the body
  exactly, with no gaps and nothing to nudge into place.
- Open the file you're changing, or `_template.png` (the whole pet, faded) to paint
  something new on. Paint on a layer above, hide the rest, export as PNG under the
  piece's name.
- There's room past the pet on every side for wings, staffs and halos. The pet's own
  120-unit box is the middle 480 × 480 (4 pixels a unit).

**Pieces that wear the pet's colour** are named `….tint.png` (the body, arms, legs,
`hand-r`, the sprout) and painted in greys: **mid grey (#808080) becomes exactly the pet's
colour**, darker greys shade it, lighter ones light it, white stays white. One painting
works for every colour in the wardrobe, and turns icy when it's frozen. Everything else
keeps the colours you paint.

## What moves

Each piece rides the part it's on. The arms and legs walk and swing, the torso breathes,
leans and bounces with everything worn on it, the eyes blink and glance, things held swing
with the arm, and zz drift and hearts float up. A piece moves as one picture: nothing
inside it animates on its own.

## What's in which file

| folder | what |
| --- | --- |
| `body/` | `body.tint` (with the belly and shine), `arm-l.tint`, `arm-r.tint`, `leg-l.tint`, `leg-r.tint`, `hand-r.tint` (the hand over anything it holds), `sprout.tint`, `sprout-leaf2.tint` (stage 2), `sprout-bloom` (stage 3), `cheeks` (when happy) |
| `face/` | eyes: `eyes-open`, `eyes-smile`, `eyes-closed`, `eyes-lonely`, `eyes-bored`. Mouths: `mouth`, `mouth-smile`, `mouth-closed`, `mouth-lonely`, `mouth-bored`, `mouth-hungry`, `mouth-thirsty` |
| `items/` | one file per wardrobe item, named by its id. Some come in parts: `cape` and `cloak` (front) with `cape-back` and `cloak-back` (behind the body); `strap` and `strap-wide` (shared by the satchel, quiver and potions); `quiver-buckle`; `potions` and `potion-mid`; `amulet-cord`, `pendant-cord`, `tooth-cord` (worn when there's nothing else to hang from) and `pendant-ring` |
| `marks/` | `zz` (asleep), `ice` (frozen), `comfort`, `thirsty`, `hearts` |

Behind the body: `wings`, `dragonwings`, `phoenixwings`, `cape-back`, `cloak-back`,
`tail`, `quiver`, `elfears`. Held: `sword`, `staff`, `crystalstaff`, `lute`, `lantern` (right hand),
`spellbook`, `shield` (left).

## Keep it light

The wardrobe shows dozens of pets at once. Each file loads once, and only when it's worn.
Keep them at 720 × 720 and export as plain PNG. Mostly transparent, they're 10–40 KB.
