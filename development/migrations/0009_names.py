import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    """Private names (issue #214), step 1: nullable columns and the former-names table."""

    dependencies = [
        ("development", "0008_merge_20261024_1619"),
    ]

    operations = [
        migrations.AddField(
            model_name="developmentrecipe",
            name="name",
            field=models.SlugField(editable=False, max_length=255, null=True),
        ),
        migrations.AddField(
            model_name="cookbook",
            name="name",
            field=models.SlugField(editable=False, max_length=255, null=True),
        ),
        migrations.CreateModel(
            name="FormerName",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("name", models.SlugField(max_length=255)),
                (
                    "cookbook",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="former_names",
                        to="development.cookbook",
                    ),
                ),
                (
                    "recipe",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="former_names",
                        to="development.developmentrecipe",
                    ),
                ),
            ],
            options={
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(("recipe__isnull", True))
                        ^ models.Q(("cookbook__isnull", True)),
                        name="former_name_has_one_owner",
                    )
                ],
            },
        ),
    ]
