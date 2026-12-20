from django.db import migrations, models


class Migration(migrations.Migration):
    """Private names, step 3: required and unique inside one kitchen."""

    dependencies = [
        ("development", "0010_fill_names"),
    ]

    operations = [
        migrations.AlterField(
            model_name="developmentrecipe",
            name="name",
            field=models.SlugField(editable=False, max_length=255),
        ),
        migrations.AlterField(
            model_name="cookbook",
            name="name",
            field=models.SlugField(editable=False, max_length=255),
        ),
        migrations.AddConstraint(
            model_name="developmentrecipe",
            constraint=models.UniqueConstraint(
                fields=("user", "name"), name="recipe_name_unique_per_cook"
            ),
        ),
        migrations.AddConstraint(
            model_name="developmentrecipe",
            constraint=models.UniqueConstraint(
                condition=models.Q(("user__isnull", True)),
                fields=("name",),
                name="sample_recipe_name_unique",
            ),
        ),
        migrations.AddConstraint(
            model_name="cookbook",
            constraint=models.UniqueConstraint(
                fields=("user", "name"), name="cookbook_name_unique_per_cook"
            ),
        ),
    ]
