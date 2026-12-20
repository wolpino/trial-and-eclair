import { useEffect, useState } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";

import { fetchCookbook, fetchDevelopmentRecipe } from "../api/development";
import { fetchSampleRecipe } from "../api/samples";
import { NotFoundView } from "./KitchenViews";

/*
 * Old addresses (decision 005) go to the new ones, replacing the history entry
 * and keeping its state, so Back and Close still return to the kitchen.
 */

/** A fixed redirect: `/login` → `/sign-in`, `/recipe-box/:recipeId` → `/box/:recipeId`. */
export function RedirectTo({ to }: { to: string }) {
  const location = useLocation();
  const params = useParams();
  const target = to.replace(/:(\w+)/g, (_, key: string) => params[key] ?? "");
  return <Navigate to={target + location.search} replace state={location.state} />;
}

/** An id in the old address becomes the name in the new one, after one lookup. */
function RedirectById({ load }: { load: (id: string) => Promise<string> }) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [target, setTarget] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    load(id)
      .then((to) => !cancelled && setTarget(to))
      .catch(() => !cancelled && setTarget(null));
    return () => {
      cancelled = true;
    };
  }, [id, load]);

  if (target === null) return <NotFoundView />;
  if (target === undefined) return null;
  return <Navigate to={target} replace state={location.state} />;
}

async function notebookAddress(id: string): Promise<string> {
  const recipe = await fetchDevelopmentRecipe(id);
  return `/notebook/${recipe.name}/trial-${recipe.current_version.version_number}`;
}

async function sampleNotebookAddress(id: string): Promise<string> {
  const recipe = await fetchSampleRecipe(id);
  return `/notebook/${recipe.name}/trial-${recipe.current_version.version_number}`;
}

async function cookbookAddress(id: string): Promise<string> {
  const cookbook = await fetchCookbook(id);
  return `/library/cookbooks/${cookbook.name}`;
}

export const RedirectLabRecipe = () => <RedirectById load={notebookAddress} />;
export const RedirectSampleRecipe = () => <RedirectById load={sampleNotebookAddress} />;
export const RedirectCookbook = () => <RedirectById load={cookbookAddress} />;
