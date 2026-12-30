# Design: the living grow log

**Draft for #1093. Nothing here is decided until the owner has chosen.**

Growers keep a log, write on plant labels and think in hours of light. These things carry the app. Everything else is quiet, so that a wet thumb in a warm tent finds the right button.

## The four parts

- **The label** is the head of every plant: name, phase, day. Its tip always sticks in the strip of life, on today. Label and strip are one sign and never appear apart.
- **The strips.** The strip of life shows the phases from seed to jar. What has happened is filled, what is planned is an outline. The strip of light shows the 24 hours of the lamp and a mark for now.
- **The folded plant** is drawn from the data of the plant: phase, height, health, water. Plants next to each other share one scale. The text below says that it is a drawing. It is never a photo or a measurement.
- **The packet** is the front of a strain: name, type, flowering time, difficulty, aroma. The leaf gets narrower with the sativa share of the strain. The back holds the details and says where they come from.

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

All nine color themes stay, each with a light and a dark side. A theme colors the tools: page, buttons, lines. **The plant stays green in every theme**, because its color says something about the plant. Existing users keep their theme and the dark look.

## Type

Lexend for titles, names and numbers. Atkinson Hyperlegible for everything that is read; it was made for difficult viewing conditions. Both are already part of the app. Text is 17 px, small text at least 14 px. Titles are written in normal case.

## Space and touch

Main actions are at least 56 px high, the steps of a calculator 92 px. Areas are separated by space and one strong line, not by boxes. Corners: 6 px for buttons, 3 px for strips. A box means that something is a thing: a label, a packet, a tent.

## Words

An experienced grower who explains calmly. A button says what happens: "Water" opens the entry, "Watered" writes it down. No jokes about smoking, nothing that invites people to consume.

## Not allowed

The same rounded card for everything, icons in tinted circles, gradients and glow as decoration, small capitals above headings, a row of big numbers as an opening, content that fades in while scrolling, neon green on black.
