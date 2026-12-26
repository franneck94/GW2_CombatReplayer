/* Finds out when somebody glides. arcdps logs when a glider is opened or closed, but not whether one was already open at the start. */
import type { PathTrack, StepTrack } from "../model.ts";
import { StepTrackBuilder } from "../tracks.ts";

/** Everybody who glides sinks this fast, in inches per second. */
const SINK_RATE = 112.5;
/** For all of it, and from one position to the next */
const TOLERANCE = 4;
const UNEVENNESS = 12;
const MIN_SPEED = 150;
const MIN_DURATION = 700;

type Span = [start: number, end: number];

/** Nobody runs down a slope that evenly. */
function spansOfPath({ times, points, jumps }: PathTrack): Span[] {
  const spans: Span[] = [];
  /* the first and the last position of the flight */
  let first = -1;
  for (let index = 1; index <= times.length; index++) {
    const seconds = (times[index] - times[index - 1]) / 1000;
    const [x, y, z] = [0, 1, 2].map((axis) => (points[index * 3 + axis] - points[(index - 1) * 3 + axis]) / seconds);
    const glides = index < times.length && !jumps[index] && Math.abs(z - SINK_RATE) < UNEVENNESS && Math.hypot(x, y) > MIN_SPEED;
    if (glides && first < 0) first = index - 1;
    if (glides || first < 0) continue;
    const [start, end] = [times[first], times[index - 1]];
    const rate = ((points[(index - 1) * 3 + 2] - points[first * 3 + 2]) / (end - start)) * 1000;
    if (end - start >= MIN_DURATION && Math.abs(rate - SINK_RATE) < TOLERANCE) spans.push([start, end]);
    first = -1;
  }
  return spans;
}

/** The first event tells what was before it. */
function spansOfEvents({ times, values }: StepTrack, end: number): Span[] {
  const spans: Span[] = [];
  if (values.length > 0 && values[0] === 0) spans.push([-Infinity, times[0]]);
  values.forEach((value, index) => {
    if (value === 1 && values[index - 1] !== 1) spans.push([times[index], times.find((_, other) => other > index && values[other] === 0) ?? end]);
  });
  return spans;
}

export function findGliding(path: PathTrack, events: StepTrack, end: number): StepTrack | undefined {
  const spans = [...spansOfPath(path), ...spansOfEvents(events, end)].sort((a, b) => a[0] - b[0]);
  if (spans.length === 0) return undefined;
  const track = new StepTrackBuilder();
  let last: Span | undefined;
  for (const span of spans) {
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
    else {
      if (last) track.push(last[1], 0);
      last = [...span];
      track.push(Math.max(span[0], -1_000_000), 1);
    }
  }
  track.push(last![1], 0);
  return track.build();
}
