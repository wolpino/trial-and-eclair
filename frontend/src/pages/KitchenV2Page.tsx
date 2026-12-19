import { KitchenW1Scene } from "../components/kitchen/KitchenW1Scene";

/** Test page for the Wave 1 kitchen (#180), before it replaces the home kitchen. */
export function KitchenV2Page() {
  return (
    <main className="kw1-page" aria-label="Kitchen">
      <h1 className="kw1-title">Trial and Eclair</h1>
      <KitchenW1Scene />
    </main>
  );
}
