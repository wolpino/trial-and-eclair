from django.db import migrations
from django.utils.text import slugify


def _fill(model, fallback: str) -> None:
    taken: dict[object, set[str]] = {}
    for row in model.objects.filter(name__isnull=True).order_by("created_at", "pk").iterator():
        used = taken.setdefault(
            row.user_id,
            set(
                model.objects.filter(user_id=row.user_id, name__isnull=False).values_list(
                    "name", flat=True
                )
            ),
        )
        base = slugify(row.title)[:240].strip("-") or fallback
        name, n = base, 1
        while name in used:
            n += 1
            name = f"{base}-{n}"
        used.add(name)
        row.name = name
        row.save(update_fields=["name"])


def fill_names(apps, schema_editor) -> None:
    """Give every existing recipe and cookbook a name, oldest first. Safe to run twice."""
    _fill(apps.get_model("development", "DevelopmentRecipe"), "recipe")
    _fill(apps.get_model("development", "Cookbook"), "cookbook")


def clear_names(apps, schema_editor) -> None:
    for model in ("DevelopmentRecipe", "Cookbook"):
        apps.get_model("development", model).objects.update(name=None)


class Migration(migrations.Migration):
    dependencies = [
        ("development", "0009_names"),
    ]

    operations = [
        migrations.RunPython(fill_names, clear_names),
    ]
