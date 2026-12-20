import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { ApiError } from "../api/client";
import { fetchCookbookByName, fetchRecipeByName } from "../api/development";
import { fetchSampleRecipeByName } from "../api/samples";
import { canStartDeveloperTrial } from "../auth/access";
import { useAuth } from "../auth/AuthContext";
import { OpenViewError, OpenViewLoading } from "../components/OpenView";
import { StartTrialCallout } from "../components/StartTrialCallout";
import { CookbookDetailPage } from "./CookbookDetailPage";
import { CookbooksPage } from "./CookbooksPage";
import { DeveloperHomePage } from "./DeveloperHomePage";
import { DeveloperLabPage } from "./DeveloperLabPage";
import { DeveloperRecipePage } from "./DeveloperRecipePage";
import { ReferencesPage } from "./ReferencesPage";

/*
 * The open views at their decision 005 addresses. Views not rebuilt yet show
 * today's page inside the open-view frame; home cooks and guests get the
 * read-only sample at the same address.
 */

type Lookup<T> = { state: "loading" } | { state: "found"; value: T } | { state: "missing" } | { state: "failed" };

/** Finds a row by the name in the address; a 404 is "missing", anything else "failed". */
function useByName<T>(name: string | undefined, fetcher: (name: string) => Promise<T>) {
  const [lookup, setLookup] = useState<Lookup<T>>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    setLookup({ state: "loading" });
    fetcher(name)
      .then((value) => !cancelled && setLookup({ state: "found", value }))
      .catch((err: unknown) => {
        if (cancelled) return;
        setLookup({ state: err instanceof ApiError && err.status === 404 ? "missing" : "failed" });
      });
    return () => {
      cancelled = true;
    };
  }, [name, attempt, fetcher]);
  return { lookup, retry: () => setAttempt((n) => n + 1) };
}

export function NotFoundView() {
  return (
    <main className="page-shell not-found">
      <h1>That page isn&rsquo;t here.</h1>
      <p>
        <Link to="/kitchen">Back to the kitchen</Link>
      </p>
    </main>
  );
}

/** Whiteboard, recipe log, Settings: drawn, built in their own tasks. */
export function NotBuiltView({ title }: { title: string }) {
  return (
    <main className="page-shell">
      <h1>{title}</h1>
      <p>Coming soon.</p>
    </main>
  );
}

/** Today's way to become a developer, shown with the samples until the paid plan card (#210). */
function TrialOffer() {
  const { user } = useAuth();
  return user && canStartDeveloperTrial(user) ? (
    <div className="page-shell">
      <StartTrialCallout />
    </div>
  ) : null;
}

export function IdeasView() {
  const { hasDeveloperAccess } = useAuth();
  return (
    <>
      <TrialOffer />
      <DeveloperHomePage sample={!hasDeveloperAccess} />
    </>
  );
}

export function NotebookView() {
  const { hasDeveloperAccess } = useAuth();
  return (
    <>
      <TrialOffer />
      <DeveloperLabPage sample={!hasDeveloperAccess} />
    </>
  );
}

const TRIAL = /^trial-(\d+)$/;

/** `/notebook/<recipe>/trial-<n>`: an old name or a missing trial number is put right in place. */
export function NotebookRecipeView() {
  const { hasDeveloperAccess } = useAuth();
  const { name, trial } = useParams<{ name: string; trial?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { lookup, retry } = useByName(
    name,
    hasDeveloperAccess ? fetchRecipeByName : fetchSampleRecipeByName,
  );

  const recipe = lookup.state === "found" ? lookup.value : null;
  const trialOk = trial === undefined || TRIAL.test(trial);
  useEffect(() => {
    if (!recipe) return;
    if (recipe.name !== name || trial === undefined) {
      const t = trial ?? `trial-${recipe.current_version.version_number}`;
      navigate(`/notebook/${recipe.name}/${t}`, { replace: true, state: location.state });
    }
  }, [recipe, name, trial, navigate, location.state]);

  if (lookup.state === "missing" || !trialOk) return <NotFoundView />;
  if (lookup.state === "failed") return <OpenViewError onRetry={retry} />;
  if (!recipe) return <OpenViewLoading />;
  return <DeveloperRecipePage sample={!hasDeveloperAccess} recipeId={recipe.id} />;
}

export function LibraryView() {
  const { hasDeveloperAccess } = useAuth();
  return (
    <>
      {hasDeveloperAccess ? <CookbooksPage /> : null}
      <ReferencesPage />
    </>
  );
}

export function LibraryCookbookView() {
  const { name } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { lookup, retry } = useByName(name, fetchCookbookByName);
  const cookbook = lookup.state === "found" ? lookup.value : null;

  useEffect(() => {
    if (cookbook && cookbook.name !== name) {
      navigate(`/library/cookbooks/${cookbook.name}`, { replace: true, state: location.state });
    }
  }, [cookbook, name, navigate, location.state]);

  if (lookup.state === "missing") return <NotFoundView />;
  if (lookup.state === "failed") return <OpenViewError onRetry={retry} />;
  if (!cookbook) return <OpenViewLoading />;
  return <CookbookDetailPage cookbookId={cookbook.id} />;
}
