import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";

// Copies of design/kitchen-w1/kitchen.svg and hit-areas.json (made by prep.cjs, #182).
// Copied, not imported from design/: the Docker build only sees frontend/.
import kitchenSvg from "../../assets/kitchen-w1.svg?raw";
import hitAreas from "../../assets/kitchen-w1-hit-areas.json";
import { useAuth } from "../../auth/AuthContext";
import "../../styles/kitchen-w1.css";

const WIDTH = 868;
const HEIGHT = 485;

type Box = [number, number, number, number];
const AREAS = hitAreas as unknown as Record<string, Box>;

/** One box around several objects' boxes. */
function around(...names: string[]): Box {
  const boxes = names.map((name) => AREAS[name]);
  const left = Math.min(...boxes.map(([x]) => x));
  const top = Math.min(...boxes.map(([, y]) => y));
  const right = Math.max(...boxes.map(([x, , w]) => x + w));
  const bottom = Math.max(...boxes.map(([, y, , h]) => y + h));
  return [left, top, right - left, bottom - top];
}

function placed([x, y, w, h]: Box): CSSProperties {
  return {
    left: `${(x / WIDTH) * 100}%`,
    top: `${(y / HEIGHT) * 100}%`,
    width: `${(w / WIDTH) * 100}%`,
    height: `${(h / HEIGHT) * 100}%`,
  };
}

/** Evening from 8 pm local time (REFERENCE); the morning starts at 6 am. */
export function isEvening(now: Date): boolean {
  const hour = now.getHours();
  return hour >= 20 || hour < 6;
}

function useEvening(): boolean {
  const [evening, setEvening] = useState(() => isEvening(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setEvening(isEvening(new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return evening;
}

// Clicks: eclair 1 taken, eclair 2 taken, two bites of eclair 3, then it's gone.
const RACK_LABELS = [
  "Eclair rack: take an eclair",
  "Eclair rack: take another eclair",
  "Eclair rack: bite the last eclair",
  "Eclair rack: another bite",
  "Eclair rack: finish the eclair",
  "Eclair rack (empty)",
];
const LAST_STEP = RACK_LABELS.length - 1;

/**
 * The Wave 1 kitchen (#180): Ari's drawing with a real link or button over
 * each object. Pointing or keyboard focus glows the object (kitchen-w1.css);
 * nothing moves. Eclairs are eaten per visit: a reload puts them back.
 */
export function KitchenW1Scene() {
  const { hasDeveloperAccess } = useAuth();
  const sample = !hasDeveloperAccess;
  const evening = useEvening();
  const [eaten, setEaten] = useState(0);

  const sampleLabel = (name: string) => (sample ? `${name} (sample)` : name);

  return (
    <div className="kw1" data-eaten={eaten} data-evening={evening ? "" : undefined}>
      {/* Our own build asset, not user content. */}
      <div className="kw1-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: kitchenSvg }} />

      {/* In the drawing's stacking order, so whatever is drawn in front wins where boxes overlap. */}
      <Link className="kw1-hit" data-glow="library" style={placed(AREAS.library)} to="/references" aria-label="Library" />
      {/* Whiteboard and clipboard aren't built yet: they glow but go nowhere. */}
      <button type="button" className="kw1-hit" data-glow="clipboard" style={placed(AREAS.clipboard)} aria-label="Kitchen log (not built yet)" />
      <Link
        className="kw1-hit"
        data-glow="ideas"
        style={placed(AREAS.ideas)}
        to={sample ? "/sample/board" : "/developer"}
        aria-label={sampleLabel("Cork board")}
      />
      <button type="button" className="kw1-hit" data-glow="whiteboard" style={placed(AREAS.whiteboard)} aria-label="Whiteboard (not built yet)" />
      <button
        type="button"
        className="kw1-hit"
        data-glow="rack"
        style={placed(around("rack", "eclair 1", "eclair 2", "eclair 3"))}
        aria-label={RACK_LABELS[eaten]}
        onClick={() => setEaten((n) => Math.min(n + 1, LAST_STEP))}
      />
      <Link
        className="kw1-hit"
        data-glow="notebook"
        style={placed(AREAS.notebook)}
        to={sample ? "/sample/lab" : "/developer/lab"}
        aria-label={sampleLabel("Lab notebook")}
      />
      <Link
        className="kw1-hit"
        data-glow="journals"
        style={placed(AREAS.journals)}
        to={sample ? "/sample/lab" : "/developer/lab"}
        aria-label={sampleLabel("Trial journal")}
      />
      <Link className="kw1-hit" data-glow="box" style={placed(AREAS.box)} to="/recipe-box" aria-label="Recipe box" />
      {/* The mixer isn't clickable, but it sits on top of the whiteboard's box and wins. */}
      <div className="kw1-block" style={placed(AREAS.mixer)} aria-hidden="true" />
    </div>
  );
}
