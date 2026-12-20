"""Private names for recipes and cookbooks (issue #214, decision 005)."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TestCase, TransactionTestCase
from rest_framework import status
from rest_framework.test import APIClient

from . import services
from .models import Cookbook, DevelopmentRecipe

User = get_user_model()


def _developer(username: str):
    return User.objects.create_user(username=username, password="strong-pass-1", role="developer")


class RecipeNameTests(TestCase):
    def setUp(self) -> None:
        self.dev = _developer("dev")
        self.other = _developer("other")

    def test_new_recipe_gets_a_name_from_its_title(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Croissants")
        self.assertEqual(recipe.name, "croissants")

    def test_same_title_in_same_kitchen_gets_dash_two(self) -> None:
        services.create_development_recipe(self.dev, title="Croissants")
        second = services.create_development_recipe(self.dev, title="Croissants")
        third = services.create_development_recipe(self.dev, title="Croissants")
        self.assertEqual(second.name, "croissants-2")
        self.assertEqual(third.name, "croissants-3")

    def test_another_cook_can_have_the_same_name(self) -> None:
        services.create_development_recipe(self.dev, title="Croissants")
        theirs = services.create_development_recipe(self.other, title="Croissants")
        self.assertEqual(theirs.name, "croissants")

    def test_title_with_no_letters_still_gets_a_name(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="!!!")
        self.assertEqual(recipe.name, "recipe")

    def test_rename_gives_a_new_name_and_keeps_the_old_one(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Croissants")
        recipe.title = "Pain au chocolat"
        recipe.save()
        self.assertEqual(recipe.name, "pain-au-chocolat")
        self.assertEqual(DevelopmentRecipe.objects.by_name(self.dev, "croissants"), recipe)
        self.assertEqual(DevelopmentRecipe.objects.by_name(self.dev, "pain-au-chocolat"), recipe)

    def test_old_name_is_not_given_to_a_new_recipe(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Croissants")
        recipe.title = "Pain au chocolat"
        recipe.save()
        newer = services.create_development_recipe(self.dev, title="Croissants")
        self.assertEqual(newer.name, "croissants-2")
        self.assertEqual(DevelopmentRecipe.objects.by_name(self.dev, "croissants"), recipe)

    def test_renaming_back_takes_the_old_name_again(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Croissants")
        recipe.title = "Pain au chocolat"
        recipe.save()
        recipe.title = "Croissants"
        recipe.save()
        self.assertEqual(recipe.name, "croissants")
        self.assertEqual(DevelopmentRecipe.objects.by_name(self.dev, "pain-au-chocolat"), recipe)

    def test_saving_without_a_title_change_keeps_the_name(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Croissants")
        recipe.status = "draft"
        recipe.save()
        self.assertEqual(recipe.name, "croissants")
        self.assertEqual(recipe.former_names.count(), 0)

    def test_by_name_is_scoped_to_one_kitchen(self) -> None:
        services.create_development_recipe(self.dev, title="Croissants")
        self.assertIsNone(DevelopmentRecipe.objects.by_name(self.other, "croissants"))

    def test_samples_share_one_name_space(self) -> None:
        first = DevelopmentRecipe.objects.create(is_sample=True, title="Brioche")
        second = DevelopmentRecipe.objects.create(is_sample=True, title="Brioche")
        mine = services.create_development_recipe(self.dev, title="Brioche")
        self.assertEqual((first.name, second.name, mine.name), ("brioche", "brioche-2", "brioche"))


class CookbookNameTests(TestCase):
    def setUp(self) -> None:
        self.dev = _developer("dev")

    def test_cookbook_names_follow_the_same_rules(self) -> None:
        first = Cookbook.objects.create(user=self.dev, title="Weekend Bakes")
        second = Cookbook.objects.create(user=self.dev, title="Weekend Bakes")
        self.assertEqual((first.name, second.name), ("weekend-bakes", "weekend-bakes-2"))
        first.title = "Sunday Bakes"
        first.save()
        self.assertEqual(Cookbook.objects.by_name(self.dev, "weekend-bakes"), first)

    def test_a_recipe_and_a_cookbook_can_share_a_name(self) -> None:
        recipe = services.create_development_recipe(self.dev, title="Bread")
        cookbook = Cookbook.objects.create(user=self.dev, title="Bread")
        self.assertEqual((recipe.name, cookbook.name), ("bread", "bread"))


class NameLookupAPITests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        self.dev = _developer("dev")
        self.other = _developer("other")
        self.recipe = services.create_development_recipe(self.dev, title="Croissants")
        for _ in range(3):
            services.save_new_version(self.recipe, version_notes="")
        self.cookbook = Cookbook.objects.create(user=self.dev, title="Weekend Bakes")

    def test_recipe_by_name_returns_the_name(self) -> None:
        self.client.force_login(self.dev)
        response = self.client.get("/api/v1/recipes/by-name/croissants/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], str(self.recipe.id))
        self.assertEqual(response.data["name"], "croissants")

    def test_recipe_by_old_name_returns_the_current_name(self) -> None:
        self.recipe.title = "Pain au chocolat"
        self.recipe.save()
        self.client.force_login(self.dev)
        response = self.client.get("/api/v1/recipes/by-name/croissants/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "pain-au-chocolat")

    def test_trial_by_number(self) -> None:
        self.client.force_login(self.dev)
        response = self.client.get("/api/v1/recipes/by-name/croissants/trials/4/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["version_number"], 4)

    def test_missing_trial_is_404(self) -> None:
        self.client.force_login(self.dev)
        response = self.client.get("/api/v1/recipes/by-name/croissants/trials/9/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cookbook_by_name(self) -> None:
        self.client.force_login(self.dev)
        response = self.client.get("/api/v1/cookbooks/by-name/weekend-bakes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], str(self.cookbook.id))
        self.assertEqual(response.data["name"], "weekend-bakes")

    def test_another_cooks_name_is_404(self) -> None:
        self.client.force_login(self.other)
        for url in (
            "/api/v1/recipes/by-name/croissants/",
            "/api/v1/recipes/by-name/croissants/trials/1/",
            "/api/v1/cookbooks/by-name/weekend-bakes/",
        ):
            self.assertEqual(self.client.get(url).status_code, status.HTTP_404_NOT_FOUND, url)

    def test_sample_recipe_by_name(self) -> None:
        sample = DevelopmentRecipe.objects.create(is_sample=True, title="Brioche")
        self.client.force_login(self.other)
        response = self.client.get("/api/v1/sample-recipes/by-name/brioche/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], str(sample.id))

    def test_name_is_read_only(self) -> None:
        self.client.force_login(self.dev)
        response = self.client.patch(
            f"/api/v1/recipes/{self.recipe.id}/", {"name": "hacked"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "croissants")


class FillNamesMigrationTests(TransactionTestCase):
    before = [("development", "0008_merge_20261024_1619")]
    after = [("development", "0011_names_required")]

    def _migrate(self, targets):
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(targets)
        return executor.loader.project_state(targets).apps

    def tearDown(self) -> None:
        self._migrate(MigrationExecutor(connection).loader.graph.leaf_nodes())

    def test_fills_names_for_existing_rows_without_clashes_and_reverses(self) -> None:
        old = self._migrate(self.before)
        OldRecipe = old.get_model("development", "DevelopmentRecipe")
        OldCookbook = old.get_model("development", "Cookbook")
        # Only development is migrated back; accounts tables stay current.
        dev = _developer("dev").pk
        other = _developer("other").pk
        OldRecipe.objects.create(user_id=dev, title="Croissants")
        OldRecipe.objects.create(user_id=dev, title="Croissants")
        OldRecipe.objects.create(user_id=other, title="Croissants")
        OldRecipe.objects.create(is_sample=True, title="Croissants")
        OldRecipe.objects.create(is_sample=True, title="Croissants")
        OldCookbook.objects.create(user_id=dev, title="Weekend Bakes")

        new = self._migrate(self.after)
        Recipe = new.get_model("development", "DevelopmentRecipe")
        Book = new.get_model("development", "Cookbook")
        self.assertEqual(
            sorted(Recipe.objects.filter(user__username="dev").values_list("name", flat=True)),
            ["croissants", "croissants-2"],
        )
        self.assertEqual(Recipe.objects.get(user__username="other").name, "croissants")
        self.assertEqual(
            sorted(Recipe.objects.filter(is_sample=True).values_list("name", flat=True)),
            ["croissants", "croissants-2"],
        )
        self.assertEqual(Book.objects.get().name, "weekend-bakes")

        self._migrate(self.before)  # reversible
