# ADHD Scheduler

An ADHD-friendly time-blocking and task app for Android, built with Expo /
React Native. Designed around one idea: **planning should never feel like
punishment.**

## The principles

- **Zero-guilt rescheduling** — nothing is ever "overdue" in red. Slipped
  blocks just go quiet, and one tap on **⟳ Reshuffle** slides them into the
  next free slots. If the day is full, they return to the Brain Dump and wait.
- **Visual time** — the focus screen shows a big ring that physically drains
  as the block passes, because a shrinking shape beats a digital clock when
  time blindness hits. Running over shows a soft "taking longer is fine".
- **Low-friction capture** — the Brain Dump takes rapid-fire thoughts with no
  times, no categories, no decisions. The keyboard stays up between entries.
- **Tactile wins** — finishing a task fires a haptic drumroll, pastel
  confetti, and points. Points only ever go up.
- **Sensory-friendly** — soft off-white surfaces, five pastel category
  colors, generous white space.

## Using it

1. **Dump** — type a thought, hit enter, repeat.
2. **Place** — hold & drag a chip onto the timeline (or tap it, then tap a
   slot). Tap the `30m` pill on a block to stretch it to 60/90 minutes. Drag
   a block off the timeline to send it back to the Brain Dump.
3. **Focus** — tap a block for full-screen Now mode: the task, the draining
   ring, and a huge **Done** button. Nothing else.
4. **Slip** — hit the **Oops** button: sweep past tasks back to the Brain
   Dump, or shift the rest of the day +30 minutes. No lecture either way.

## Running the app

```bash
npm install
npx expo start --android   # Expo Go or a dev build on Android
```

Development checks:

```bash
npm run typecheck   # tsc --noEmit
npm test            # jest (store + scheduling logic)
```

## Stack

Expo SDK 57 · React Native 0.86 · expo-router · NativeWind v4 (Tailwind) ·
Zustand + AsyncStorage (persisted locally) · Reanimated 4 + Gesture Handler ·
react-native-draggable-flatlist · expo-haptics · react-native-svg

## Layout

```
app/                    expo-router screens
  index.tsx             Today: header, Brain Dump, timeline, Oops FAB
  focus/[id].tsx        full-screen Now mode
src/
  store/scheduling.ts   pure slot math (tested)
  store/useTaskStore.ts persisted Zustand store
  components/           Timeline, TaskBlock, BrainDump, DragContext,
                        DragGhost, CountdownRing, Confetti, OopsButton, …
  theme/                pastel palette + timeline layout constants
```
