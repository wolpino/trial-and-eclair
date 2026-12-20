import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { usePhoneLayout } from "../lib/usePhoneLayout";

import { ApiError } from "../api/client";
import { ComparePanel } from "../components/lab/ComparePanel";
import { LabJournal } from "../components/lab/LabJournal";
import { LabTestSessions, readBakeFields } from "../components/lab/LabTestSessions";
import { MarginTools } from "../components/lab/MarginTools";
import { NotebookMargin } from "../components/lab/NotebookMargin";
import { NotebookOverlay } from "../components/lab/NotebookOverlay";
import { NotebookSpread } from "../components/lab/NotebookSpread";
import { PublishPanel } from "../components/lab/PublishPanel";
import {
  SpreadActions,
  SpreadHeader,
  SpreadIngredients,
  SpreadSteps,
  VersionNotes,
} from "../components/lab/SpreadContent";
import { VersionFlip } from "../components/lab/VersionFlip";
import {
  compareVersions,
  createJournalEntry,
  createTestSession,
  createVersionIngredientLine,
  createVersionStep,
  deleteJournalEntry,
  deleteTestSession,
  deleteTestSessionPhoto,
  deleteVersionIngredientLine,
  deleteVersionStep,
  fetchDevelopmentRecipe,
  fetchJournal,
  fetchRecipeVersions,
  fetchTestSessions,
  patchRecipeVersion,
  patchVersionStep,
  publishRecipe,
  saveNewVersion,
  unpublishRecipe,
  uploadTestSessionPhoto,
  type DevelopmentRecipe,
  type JournalEntry,
  type RecipeVersion,
  type TestSession,
  type VersionDiff,
} from "../api/development";
import { fetchSampleRecipe } from "../api/samples";
import "../styles/lab.css";

type PhoneNotebookPage = "ingredients" | "steps";

/** One Lab notebook. `sample` shows a shared sample recipe, read only, for home cooks. */
export function DeveloperRecipePage({
  sample = false,
  recipeId: recipeIdProp,
}: {
  sample?: boolean;
  /** Given when the address carries the recipe's name, not its id (decision 005). */
  recipeId?: string;
}) {
  const params = useParams<{ recipeId: string }>();
  const recipeId = recipeIdProp ?? params.recipeId;
  const [recipe, setRecipe] = useState<DevelopmentRecipe | null>(null);
  const [versions, setVersions] = useState<RecipeVersion[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [testSessions, setTestSessions] = useState<TestSession[]>([]);
  const [sampleSessions, setSampleSessions] = useState<Record<string, TestSession[]>>({});
  const [activeVersionId, setActiveVersionId] = useState("");
  const [draftVersion, setDraftVersion] = useState<RecipeVersion | null>(null);
  const [diff, setDiff] = useState<VersionDiff | null>(null);
  const [leftVersion, setLeftVersion] = useState("");
  const [rightVersion, setRightVersion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [journalBody, setJournalBody] = useState("");
  const [journalOpen, setJournalOpen] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishSlug, setPublishSlug] = useState("");
  const [publishStory, setPublishStory] = useState("");
  const [publishHeroImage, setPublishHeroImage] = useState<File | null>(null);
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessionOutcome, setSessionOutcome] = useState("");
  const [sessionPhotos, setSessionPhotos] = useState<File[]>([]);
  const [phonePage, setPhonePage] = useState<PhoneNotebookPage>("ingredients");
  const isPhone = usePhoneLayout();

  useEffect(() => {
    if (!recipeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    if (sample) {
      fetchSampleRecipe(recipeId)
        .then((data) => {
          const sessions = Object.fromEntries(
            data.versions.map((version) => [version.id, version.test_sessions]),
          );
          setRecipe(data);
          setVersions(data.versions);
          setSampleSessions(sessions);
          setActiveVersionId(data.current_version.id);
          setDraftVersion(data.current_version);
          setTestSessions(sessions[data.current_version.id] ?? []);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(err instanceof ApiError ? err.message : "Could not load recipe.");
        })
        .finally(() => setLoading(false));
      return;
    }
    Promise.all([
      fetchDevelopmentRecipe(recipeId),
      fetchRecipeVersions(recipeId),
      fetchJournal(recipeId),
    ])
      .then(async ([recipeData, versionData, journalData]) => {
        setRecipe(recipeData);
        setVersions(versionData);
        setJournal(journalData);
        setActiveVersionId(recipeData.current_version.id);
        setDraftVersion(recipeData.current_version);
        setTestSessions(
          await fetchTestSessions(recipeData.current_version.id),
        );
        if (versionData.length > 0) {
          setLeftVersion(versionData[0].id);
        }
        if (versionData.length > 1) {
          setRightVersion(versionData[versionData.length - 1].id);
        }
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Could not load recipe.");
      })
      .finally(() => setLoading(false));
  }, [recipeId, sample]);

  const currentVersionId = recipe?.current_version.id ?? "";
  const isCurrentVersion = activeVersionId === currentVersionId;
  const editable = isCurrentVersion && !sample;
  const shelfPath = "/notebook";

  const displayedVersion = useMemo(() => {
    if (isCurrentVersion && draftVersion) {
      return draftVersion;
    }
    return versions.find((version) => version.id === activeVersionId) ?? draftVersion;
  }, [activeVersionId, draftVersion, isCurrentVersion, versions]);

  async function reload() {
    if (!recipeId) {
      return;
    }
    const [recipeData, versionData, journalData] = await Promise.all([
      fetchDevelopmentRecipe(recipeId),
      fetchRecipeVersions(recipeId),
      fetchJournal(recipeId),
    ]);
    setRecipe(recipeData);
    setVersions(versionData);
    setJournal(journalData);
    setActiveVersionId(recipeData.current_version.id);
    setDraftVersion(recipeData.current_version);
    const versionId =
      activeVersionId === recipeData.current_version.id
        ? recipeData.current_version.id
        : activeVersionId;
    if (versionId) {
      setTestSessions(await fetchTestSessions(versionId));
    }
  }

  async function reloadTestSessions(versionId: string) {
    if (sample) {
      setTestSessions(sampleSessions[versionId] ?? []);
      return;
    }
    setTestSessions(await fetchTestSessions(versionId));
  }

  function selectVersion(versionId: string) {
    setActiveVersionId(versionId);
    if (versionId === currentVersionId && recipe && activeVersionId !== currentVersionId) {
      setDraftVersion(recipe.current_version);
    }
    void reloadTestSessions(versionId);
  }

  function updateDraftField<K extends keyof RecipeVersion>(
    field: K,
    value: RecipeVersion[K],
  ) {
    if (!draftVersion) {
      return;
    }
    setDraftVersion({ ...draftVersion, [field]: value });
  }

  async function handleSaveVersion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!recipe || !draftVersion || !isCurrentVersion) {
      return;
    }
    setSaving(true);
    try {
      await patchRecipeVersion(recipe.id, draftVersion.id, {
        title: draftVersion.title,
        description: draftVersion.description,
        version_notes: draftVersion.version_notes,
        equipment_notes: draftVersion.equipment_notes,
        prep_minutes: draftVersion.prep_minutes,
        cook_minutes: draftVersion.cook_minutes,
        story: draftVersion.story,
      });
      await reload();
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNewVersion() {
    if (!recipe || !draftVersion || !isCurrentVersion) {
      return;
    }
    setSaving(true);
    try {
      await patchRecipeVersion(recipe.id, draftVersion.id, {
        title: draftVersion.title,
        description: draftVersion.description,
        version_notes: draftVersion.version_notes,
        equipment_notes: draftVersion.equipment_notes,
        prep_minutes: draftVersion.prep_minutes,
        cook_minutes: draftVersion.cook_minutes,
        story: draftVersion.story,
      });
      await saveNewVersion(recipe.id, draftVersion.version_notes);
      await reload();
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not save version.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCompare() {
    if (!recipe || !leftVersion || !rightVersion) {
      return;
    }
    try {
      setDiff(await compareVersions(recipe.id, leftVersion, rightVersion));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not compare.");
    }
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!recipe) {
      return;
    }
    setSaving(true);
    try {
      await publishRecipe(recipe.id, {
        slug: publishSlug || undefined,
        story: publishStory || undefined,
        hero_image: publishHeroImage ?? undefined,
      });
      await reload();
      setPublishOpen(false);
      setPublishHeroImage(null);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not publish.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUnpublish() {
    if (!recipe) {
      return;
    }
    setSaving(true);
    try {
      await unpublishRecipe(recipe.id);
      await reload();
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not unpublish.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTestSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!displayedVersion) {
      return;
    }
    const form = event.currentTarget;
    try {
      const session = await createTestSession(displayedVersion.id, {
        notes: sessionNotes,
        outcome: sessionOutcome,
        ...readBakeFields(form),
      });
      for (const photo of sessionPhotos) {
        await uploadTestSessionPhoto(session.id, photo);
      }
      form.reset();
      setSessionNotes("");
      setSessionOutcome("");
      setSessionPhotos([]);
      await reloadTestSessions(displayedVersion.id);
      setJournalOpen(true);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not log bake session.");
    }
  }

  async function handleAddJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!recipe || !displayedVersion) {
      return;
    }
    try {
      await createJournalEntry({
        recipe: recipe.id,
        body: journalBody,
        version_snapshot: displayedVersion.id,
      });
      setJournalBody("");
      setJournal(await fetchJournal(recipe.id));
      setJournalOpen(true);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not save journal entry.");
    }
  }

  if (loading) {
    return <p className="status-message">Loading notebook…</p>;
  }

  if (error && !recipe) {
    return (
      <main className="lab-page">
        <p className="lab-form-error">{error}</p>
        <Link className="lab-back-link" to={shelfPath}>
          Back to lab
        </Link>
      </main>
    );
  }

  if (!recipe || !displayedVersion) {
    return (
      <main className="lab-page">
        <p className="lab-form-error">Recipe not found.</p>
        <Link className="lab-back-link" to={shelfPath}>
          Back to lab
        </Link>
      </main>
    );
  }

  const spreadHeader = (
    <>
      <SpreadHeader
        version={displayedVersion}
        editable={editable}
        onFieldChange={updateDraftField}
      />
      <SpreadActions
        editable={editable}
        saving={saving}
        onSave={(event) => void handleSaveVersion(event)}
        onSaveNewVersion={() => void handleSaveNewVersion()}
      />
    </>
  );

  const ingredientsPage = (
    <SpreadIngredients
      version={displayedVersion}
      editable={editable}
      onRemoveLine={(lineId) =>
        void deleteVersionIngredientLine(displayedVersion.id, lineId).then(reload)
      }
      onAddLine={(data) => createVersionIngredientLine(displayedVersion.id, data)}
      onAdded={() => void reload()}
    />
  );

  const stepsPage = (
    <SpreadSteps
      version={displayedVersion}
      editable={editable}
      onAdd={(data) => createVersionStep(displayedVersion.id, data)}
      onUpdate={(stepId, data) => patchVersionStep(displayedVersion.id, stepId, data)}
      onDelete={(stepId) => deleteVersionStep(displayedVersion.id, stepId)}
      onChanged={() => void reload()}
    />
  );

  const versionFlip = (
    <VersionFlip
      versions={versions}
      activeVersionId={activeVersionId}
      currentVersionId={currentVersionId}
      createdAt={recipe.created_at}
      updatedAt={recipe.updated_at}
      onSelect={selectVersion}
    />
  );

  const marginTools = sample ? (
    <p className="lab-page__note">A sample notebook, read only.</p>
  ) : (
    <MarginTools
      status={recipe.status}
      slug={recipe.slug}
      ingredientLines={displayedVersion.ingredient_lines}
      journalOpen={journalOpen}
      onCompare={() => setCompareOpen(true)}
      onPublish={() => setPublishOpen(true)}
      onToggleJournal={() => setJournalOpen((open) => !open)}
    />
  );

  const versionNotes = (
    <VersionNotes
      value={
        isCurrentVersion && draftVersion
          ? draftVersion.version_notes
          : displayedVersion.version_notes
      }
      editable={editable}
      onChange={(value) => updateDraftField("version_notes", value)}
    />
  );

  const logPages = journalOpen ? (
    <div id="lab-log-pages" className="lab-log-spread-wrap">
      <NotebookSpread
        className="notebook-spread--log"
        header={<p className="lab-log-spread__title">Log pages</p>}
      >
        {sample ? null : (
          <LabJournal
            entries={journal}
            body={journalBody}
            onBodyChange={setJournalBody}
            onSubmit={(event) => void handleAddJournal(event)}
            onDelete={(entryId) =>
              void deleteJournalEntry(entryId).then(() =>
                recipeId ? fetchJournal(recipeId).then(setJournal) : undefined,
              )
            }
          />
        )}
        <LabTestSessions
          sessions={testSessions}
          editable={editable}
          notes={sessionNotes}
          outcome={sessionOutcome}
          photos={sessionPhotos}
          onNotesChange={setSessionNotes}
          onOutcomeChange={setSessionOutcome}
          onPhotosChange={setSessionPhotos}
          onSubmit={(event) => void handleAddTestSession(event)}
          onDelete={(sessionId) =>
            void deleteTestSession(displayedVersion.id, sessionId).then(() =>
              reloadTestSessions(displayedVersion.id),
            )
          }
          onDeletePhoto={(sessionId, photoId) =>
            void deleteTestSessionPhoto(sessionId, photoId).then(() =>
              reloadTestSessions(displayedVersion.id),
            )
          }
        />
      </NotebookSpread>
    </div>
  ) : null;

  return (
    <main className="lab-page">
      <Link className="lab-back-link" to={shelfPath}>
        ← Lab shelf
      </Link>

      {error ? <p className="lab-form-error">{error}</p> : null}

      {isPhone ? (
        <div className="lab-notebook lab-notebook--marbled lab-notebook--phone">
          <NotebookSpread className="notebook-spread--single" header={spreadHeader}>
            <div className="lab-phone-sheet">
              <div className="lab-phone-pages" role="group" aria-label="Notebook page">
                <button
                  type="button"
                  className={
                    phonePage === "ingredients"
                      ? "lab-btn lab-phone-pages__btn"
                      : "lab-btn lab-btn--ghost lab-phone-pages__btn"
                  }
                  aria-pressed={phonePage === "ingredients"}
                  onClick={() => setPhonePage("ingredients")}
                >
                  Ingredients
                </button>
                <button
                  type="button"
                  className={
                    phonePage === "steps"
                      ? "lab-btn lab-phone-pages__btn"
                      : "lab-btn lab-btn--ghost lab-phone-pages__btn"
                  }
                  aria-pressed={phonePage === "steps"}
                  onClick={() => setPhonePage("steps")}
                >
                  Steps
                </button>
              </div>
              {phonePage === "ingredients" ? ingredientsPage : stepsPage}
              <details className="lab-phone-tools">
                <summary>Tools</summary>
                <div className="lab-phone-tools__body">
                  {versionFlip}
                  {marginTools}
                  {versionNotes}
                </div>
              </details>
            </div>
          </NotebookSpread>
          {logPages}
        </div>
      ) : (
        <div className="lab-notebook lab-notebook--marbled">
          <NotebookMargin side="left">
            {versionFlip}
            {marginTools}
          </NotebookMargin>
          <div className="lab-notebook__center">
            <NotebookSpread header={spreadHeader}>
              {ingredientsPage}
              {stepsPage}
            </NotebookSpread>
            {logPages}
          </div>
          <NotebookMargin side="right">{versionNotes}</NotebookMargin>
        </div>
      )}

      <NotebookOverlay
        title="Compare versions"
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
      >
        <ComparePanel
          versions={versions}
          leftVersion={leftVersion}
          rightVersion={rightVersion}
          diff={diff}
          onLeftChange={setLeftVersion}
          onRightChange={setRightVersion}
          onCompare={() => void handleCompare()}
        />
      </NotebookOverlay>

      <NotebookOverlay
        title="Publish"
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
      >
        <PublishPanel
          recipe={recipe}
          version={displayedVersion}
          slug={publishSlug}
          story={publishStory}
          heroImage={publishHeroImage}
          saving={saving}
          onSlugChange={setPublishSlug}
          onStoryChange={setPublishStory}
          onHeroImageChange={setPublishHeroImage}
          onPublish={(event) => void handlePublish(event)}
          onUnpublish={() => void handleUnpublish()}
        />
      </NotebookOverlay>
    </main>
  );
}
