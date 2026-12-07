# skills-programclass-se-2

Shared agent skills for Harvest Program Class SE 2 (26/27). Each skill is a folder containing a `SKILL.md` file with instructions that an AI agent can use for a specific task.

## Available skills

No skills have been added yet. When you contribute one, add a link to its `SKILL.md` here with a one-sentence description of what it helps with.

## Add a skill

1. Create `.github/skills/<skill-name>/SKILL.md` in this repository. Use a short, unique lowercase hyphenated name for the folder and the skill.
2. Give the file YAML frontmatter with `name` and `description` (including when the skill should be used), followed by actionable instructions. For example:

   ```markdown
   ---
   name: example-skill
   description: Helps with a specific task. Use when asked to do that task.
   ---

   Describe the steps the agent should follow.
   ```

3. Keep any supporting files in the same skill folder and refer to them from `SKILL.md`. Check that the instructions work before sharing them; review scripts and avoid including secrets.
4. Add a link and a short description to **Available skills** above (replace the empty-state message for the first skill). Open a pull request with the skill and README change so others can review and use it.

## Use a skill

Browse **Available skills** and read the linked `SKILL.md` and any supporting files before using them. To use a skill in another project with GitHub Copilot, copy its **entire folder** from this repository into that project's `.github/skills/` directory. Or copy it into `~/.copilot/skills/` to make it available in your local Copilot sessions across projects. For example, from a checkout of this repository:

```sh
mkdir -p /path/to/your-project/.github/skills
cp -R .github/skills/<skill-name> /path/to/your-project/.github/skills/
```

In this repository, contributed skills in `.github/skills/` are available without copying. Ask Copilot to perform the task described by the skill; it selects relevant skills based on their descriptions. You can mention the skill by name in your request if you want to direct it. Inspect skills and their scripts before installing them, especially when they come from other contributors.
