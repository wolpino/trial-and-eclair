import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppLayout } from "./components/AppLayout";
import { GuestRoute } from "./components/GuestRoute";
import { OpenView } from "./components/OpenView";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { HomePage } from "./pages/HomePage";
import {
  IdeasView,
  LibraryCookbookView,
  LibraryView,
  NotBuiltView,
  NotebookRecipeView,
  NotebookView,
  NotFoundView,
} from "./pages/KitchenViews";
import { LoginPage } from "./pages/LoginPage";
import { PublicCookbookPage } from "./pages/PublicCookbookPage";
import { PublicRecipePage } from "./pages/PublicRecipePage";
import { RecipeBoxPage } from "./pages/RecipeBoxPage";
import {
  RedirectCookbook,
  RedirectLabRecipe,
  RedirectSampleRecipe,
  RedirectTo,
} from "./pages/Redirects";
import { RegisterPage } from "./pages/RegisterPage";
import "./index.css";

// Lazy: the Wave 1 drawing is about 1 MB, so only signed-in pages load it.
const KitchenPage = lazy(() =>
  import("./pages/KitchenPage").then((m) => ({ default: m.KitchenPage })),
);

function Kitchen() {
  return (
    <Suspense fallback={<p className="status-message">Loading…</p>}>
      <KitchenPage />
    </Suspense>
  );
}

const view = (label: string, page: ReactNode) => <OpenView label={label}>{page}</OpenView>;

/** Addresses from decision 005. Every open view is drawn over the kitchen. */
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Kitchen />}>
          <Route path="/kitchen" element={null} />
          <Route path="/whiteboard" element={view("Whiteboard", <NotBuiltView title="Whiteboard" />)} />
          <Route path="/ideas" element={view("Idea board", <IdeasView />)} />
          <Route path="/notebook" element={view("Trials notebook", <NotebookView />)} />
          <Route path="/notebook/:name" element={view("Trials notebook", <NotebookRecipeView />)} />
          <Route
            path="/notebook/:name/:trial"
            element={view("Trials notebook", <NotebookRecipeView />)}
          />
          <Route path="/box" element={view("Recipe box", <RecipeBoxPage />)} />
          <Route path="/box/:recipeId" element={view("Recipe box", <RecipeBoxPage />)} />
          <Route path="/log" element={view("Recipe log", <NotBuiltView title="Recipe log" />)} />
          <Route path="/library" element={view("Library", <LibraryView />)} />
          <Route element={view("Cookbook", <ProtectedRoute requireDeveloper />)}>
            <Route path="/library/cookbooks/:name" element={<LibraryCookbookView />} />
          </Route>
          <Route path="/settings" element={view("Settings", <NotBuiltView title="Settings" />)} />

          {/* Old addresses (decision 005). */}
          <Route path="/developer" element={<RedirectTo to="/kitchen" />} />
          <Route path="/developer/lab" element={<RedirectTo to="/notebook" />} />
          <Route path="/developer/lab/:id" element={<RedirectLabRecipe />} />
          <Route path="/developer/cookbooks" element={<RedirectTo to="/library" />} />
          <Route path="/developer/cookbooks/:id" element={<RedirectCookbook />} />
          <Route path="/cookbooks" element={<RedirectTo to="/library" />} />
          <Route path="/cookbooks/:id" element={<RedirectCookbook />} />
          <Route path="/references" element={<RedirectTo to="/library" />} />
          <Route path="/recipe-box" element={<RedirectTo to="/box" />} />
          <Route path="/recipe-box/:recipeId" element={<RedirectTo to="/box/:recipeId" />} />
          <Route path="/sample/board" element={<RedirectTo to="/ideas" />} />
          <Route path="/sample/lab" element={<RedirectTo to="/notebook" />} />
          <Route path="/sample/lab/:id" element={<RedirectSampleRecipe />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/r/:slug" element={<PublicRecipePage />} />
          <Route path="/c/:slug" element={<PublicCookbookPage />} />
          <Route path="/" element={<HomePage />} />
          <Route element={<GuestRoute />}>
            <Route path="/sign-in" element={<LoginPage />} />
            <Route path="/sign-up" element={<RegisterPage />} />
          </Route>
          <Route path="/login" element={<RedirectTo to="/sign-in" />} />
          <Route path="/register" element={<RedirectTo to="/sign-up" />} />
          <Route path="*" element={<NotFoundView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
