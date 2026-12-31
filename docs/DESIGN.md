# Design: the living grow log

**Direction 2, "the log is the plant", chosen by the owner on 2026-12-30 (#1093). Living draft: it changes with the parts that are built (#1094 to #1099).**

Growers keep a log. In this app the log grows like the plant it is about: every entry is a leaf, every new phase a ring on the stem. This one sign carries the app. Everything else is quiet, so that a wet thumb in a warm tent finds the right button.

## The parts and their one job

- **The stem is the life of a plant.** The newest entry is at the top, the seed at the bottom. No second strip of phases appears next to it.
- **A leaf is an entry.** It opens the entry. A yellow leaf marks an entry with something to watch, and the text always says so too. A ring is the start of a phase.
- **The tip is now.** It shows the phase (sprout, leaves, bud, cut) and carries what is due.
- **The short stem** on "Plants today" shows the last entries only. A dashed foot means that more lies below; the count is in the plant. It is not a scale for height or health.
- **The label** is the identity of a plant in short: name, phase, day. It is used where a plant is named outside its own page, and for printing.
- **The strip of light** shows the 24 hours of the lamp and a mark for now, only if the light times are known.
- **The folded leaf** of the logo is the drawing style for all plants. A drawing never passes for a photo or a measurement.
- **The packet** is the front of a strain: name, type, flowering time, difficulty, aroma. The back holds the details and says where they come from.

## Plants today

The heading says how much there is to do. Then the tasks, each with one large button: overdue first, then today, later as plain text. Then the plants side by side, one stem each, standing on one line.

- One tap writes the entry. The task changes at once into "watered" with an undo button in the same place, so that a second tap cannot write a second entry.
- Nothing due: the page says so and names the next task.
- No plant yet: a seed, one sentence, one button.
- No sensor: "No sensor". A missing value is never shown as zero or estimated without saying so.
- A finished plant keeps its stem, with a cut at the top. It has no tasks.

## One plant

- **Wide:** the stem in the middle with entries on both sides, next to it a narrower column with current values, light and the other tools. New entry and photo are at the top right.
- **Narrow:** the stem moves to the left edge and all text stands on one side of it, in full width. The current values are one line under the name; "New entry" and "Photo" stay within reach of the thumb.
- Several entries on one day share the date and keep their own leaves.
- Long logs load in parts. "Find a date" and "Filter" lead to old entries without scrolling.
- For screen readers the stem is an ordered list, newest first. Leaves and rings are decoration there; date, kind and text of the entry say everything.

## The room

The log is the main view of a plant. The room shows the same places a second time and leads back to the log.

- It opens as a drawing from above with a list of the places. Everything can be done from the list; the drawing is never the only way.
- **3D starts only after "Open in 3D".** Nothing of it is loaded before. If it cannot be drawn, the drawing from above stays and the page says so in one sentence.
- A place keeps its number, from the list to the pot. A free place stays free and visible; nobody moves up. Two plants with the same name are told apart by number and phase.
- The picked place carries the action color in the drawing and in the list, and its number is filled. "Open the log" opens exactly this plant, and "Show in the room" in the log comes back to it.
- Turning, zooming and resetting have visible buttons. The room does not turn by itself.
- Full screen shows the drawing and its buttons only; Escape and "Exit full screen" lead back to the same place.
- The drawing says that it is a drawing. The air values stand next to it as text with their source, never as a color alone.

## Where a value comes from

| Sign        | Word       | Meaning                                             |
| ----------- | ---------- | --------------------------------------------------- |
| Solid dot   | Measured   | Read from a sensor or entered by hand, with its age |
| Equals sign | Calculated | Worked out from other values                        |
| Wave        | Simulated  | Estimated by the model, shown with "about"          |

The sign always stands with its word, never alone.

## Color

| Role              | Light                | Dark                 |
| ----------------- | -------------------- | -------------------- |
| Page              | `#F1F5EC`            | `#0F172A`            |
| Raised            | `#FFFFFF`            | `#1A2438`            |
| Text, second text | `#16261C`, `#4B6052` | `#EFF5EA`, `#A8B8AE` |
| Action            | `#176B41`            | `#7CCB4C`            |
| Lamp              | `#F2C230`            | `#F4C95D`            |

All nine color themes stay, each with a light and a dark side. A theme colors the tools: page, buttons, lines. **The plant stays green in every theme**, because its color says something about the plant. The stem is `#4C8B45` everywhere, at least 3:1 on every page color. Existing users keep their theme and the dark look.

## Type

Lexend for titles, names and numbers. Atkinson Hyperlegible for everything that is read; it was made for difficult viewing conditions. Both are already part of the app. Text is 17 px, small text at least 14 px. Titles are written in normal case.

## Space and touch

Main actions are at least 56 px high, the steps of a calculator 92 px. Areas are separated by space and one strong line, not by boxes. Corners: 6 px for buttons, 3 px for strips. A box means that something is a thing: a label or a packet.

## Words

An experienced grower who explains calmly. A button says what happens: "Water" opens the entry, "Watered" writes it down. No jokes about smoking, nothing that invites people to consume.

## Not allowed

The same rounded card for everything, icons in tinted circles, gradients and glow as decoration, small capitals above headings, a row of big numbers as an opening, content that fades in while scrolling, neon green on black.
