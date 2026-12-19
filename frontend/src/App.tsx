import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppLayout } from "./components/AppLayout";
import { GuestRoute } from "./components/GuestRoute";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { CookbookDetailPage } from "./pages/CookbookDetailPage";
import { CookbooksPage } from "./pages/CookbooksPage";
import { DeveloperHomePage } from "./pages/DeveloperHomePage";
import { DeveloperLabPage } from "./pages/DeveloperLabPage";
import { DeveloperRecipePage } from "./pages/DeveloperRecipePage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { PublicCookbookPage } from "./pages/PublicCookbookPage";
import { PublicRecipePage } from "./pages/PublicRecipePage";
import { RecipeBoxPage } from "./pages/RecipeBoxPage";
import { ReferencesPage } from "./pages/ReferencesPage";
import { RegisterPage } from "./pages/RegisterPage";
import "./index.css";

// Lazy: the Wave 1 drawing is about 1 MB, so only this page loads it.
const KitchenV2Page = lazy(() =>
  import("./pages/KitchenV2Page").then((m) => ({ default: m.KitchenV2Page })),
);

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Wave 1 kitchen test page (#180): full screen, outside the framed layout. */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/kitchen-v2"
            element={
              <Suspense fallback={<p className="status-message">Loading…</p>}>
                <KitchenV2Page />
              </Suspense>
            }
          />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/r/:slug" element={<PublicRecipePage />} />
          <Route path="/c/:slug" element={<PublicCookbookPage />} />
          <Route path="/" element={<HomePage />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<ProtectedRoute requireDeveloper />}>
            <Route path="/developer" element={<DeveloperHomePage />} />
            <Route path="/developer/lab" element={<DeveloperLabPage />} />
            <Route path="/developer/lab/:recipeId" element={<DeveloperRecipePage />} />
            <Route path="/developer/cookbooks" element={<CookbooksPage />} />
            <Route
              path="/developer/cookbooks/:cookbookId"
              element={<CookbookDetailPage />}
            />
          </Route>
          <Route element={<ProtectedRoute allowVisitorOnPhone />}>
            <Route path="/recipe-box" element={<RecipeBoxPage />} />
            <Route path="/recipe-box/:recipeId" element={<RecipeBoxPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/references" element={<ReferencesPage />} />
            <Route path="/sample/board" element={<DeveloperHomePage sample />} />
            <Route path="/sample/lab" element={<DeveloperLabPage sample />} />
            <Route path="/sample/lab/:recipeId" element={<DeveloperRecipePage sample />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
