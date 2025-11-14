# Pre-Commit Hook Setup

> Automatic code formatting and linting for AI-generated and human-written code

---

## 🎯 Overview

This monorepo uses **Husky** and **lint-staged** to automatically format and lint all files before every commit. This ensures consistent code quality and formatting across the entire codebase, regardless of whether code is written by AI (Claude Code) or humans.

---

## 🛠️ What Gets Checked

### TypeScript/JavaScript Files

- **ESLint**: Lints and auto-fixes code issues
- **Prettier**: Formats code to match style guide

### JSON, Markdown, YAML Files

- **Prettier**: Formats configuration files and documentation

### Terraform Files (`.tf`, `.tfvars`)

- **terraform fmt**: Formats Terraform infrastructure code

### Shell Scripts (`.sh`)

- **Bash syntax check**: Validates shell script syntax

---

## 📦 Installed Tools

### Husky v9

Git hooks manager that runs scripts before commits.

**Installation**:

```bash
npm install --save-dev husky
```

### lint-staged

Runs linters on staged git files only (faster than linting everything).

**Installation**:

```bash
npm install --save-dev lint-staged
```

---

## ⚙️ Configuration Files

### `.lintstagedrc.json`

Defines what happens to different file types:

```json
{
  "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.{js,jsx}": ["eslint --fix", "prettier --write"],
  "*.{json,md,yml,yaml}": ["prettier --write"],
  "infrastructure/**/*.tf": ["terraform fmt"]
}
```

### `.husky/pre-commit`

Git hook that runs before each commit:

```bash
#!/usr/bin/env sh
npx lint-staged
```

---

## 🚀 Setup Instructions

### For New Contributors

If you're setting up this monorepo for the first time:

```bash
# Install dependencies (includes Husky & lint-staged)
npm install

# If git repo exists, Husky will auto-install
# Otherwise, manually set up git:
git init
npm run prepare  # Installs Husky hooks
```

### Manual Setup (if needed)

```bash
# 1. Ensure Husky directory exists
mkdir -p .husky/_

# 2. Make hooks executable
chmod +x .husky/pre-commit
chmod +x .husky/_/husky.sh

# 3. Configure git hooks path (if using custom location)
git config core.hooksPath .husky
```

---

## 🔄 How It Works

### Pre-Commit Workflow

```
┌─────────────────────────────────────────┐
│  You run: git commit -m "message"       │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  Husky intercepts the commit            │
│  Runs .husky/pre-commit                 │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  lint-staged runs on staged files       │
│  ├─ *.ts, *.tsx  → ESLint + Prettier    │
│  ├─ *.js, *.jsx  → ESLint + Prettier    │
│  ├─ *.json, *.md → Prettier              │
│  └─ *.tf         → terraform fmt        │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  All checks pass?                       │
│  ├─ YES → Commit succeeds ✅            │
│  └─ NO  → Commit blocked ❌             │
│           Fix issues and retry          │
└─────────────────────────────────────────┘
```

### Example

```bash
# Stage files
git add src/components/Button.tsx
git add infrastructure/main.tf

# Attempt commit
git commit -m "feat: Add new button component"

# Pre-commit hook runs:
# ✓ Linting Button.tsx with ESLint
# ✓ Formatting Button.tsx with Prettier
# ✓ Formatting main.tf with terraform fmt
# ✓ All checks passed!
# ✓ Commit created successfully
```

---

## 📝 Commands

### Manual Formatting

If you want to format files without committing:

```bash
# Format all files
npm run format

# Check formatting (CI mode)
npm run format:check

# Format Terraform files
npm run format:terraform

# Lint and fix all workspaces
npm run lint:fix
```

### Run lint-staged Manually

```bash
# Test what would happen on commit
npx lint-staged
```

### Skip Pre-Commit Hook (NOT RECOMMENDED)

Only use this for emergencies:

```bash
git commit --no-verify -m "emergency fix"
```

**⚠️ Warning**: Skipping hooks may introduce inconsistent formatting.

---

## 🎨 Prettier Configuration

### `.prettierrc`

```json
{
  "semi": true,
  "trailingComma": "none",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "overrides": [
    {
      "files": "*.md",
      "options": {
        "proseWrap": "preserve"
      }
    },
    {
      "files": ["*.yml", "*.yaml"],
      "options": {
        "tabWidth": 2,
        "singleQuote": false
      }
    }
  ]
}
```

### `.prettierignore`

Files excluded from formatting:

```
node_modules
dist
build
.next
coverage
*.tfstate
.terraform
package-lock.json
*.min.js
.git
.husky
```

---

## 🐛 Troubleshooting

### Hook Not Running

**Problem**: Pre-commit hook doesn't run when committing.

**Solution**:

```bash
# Check if Husky is installed
ls -la .husky/pre-commit

# Ensure it's executable
chmod +x .husky/pre-commit

# Verify git hooks path
git config core.hooksPath
# Should output: .husky

# If not, set it:
git config core.hooksPath .husky
```

### Permission Denied

**Problem**: `Permission denied: .husky/pre-commit`

**Solution**:

```bash
chmod +x .husky/pre-commit
chmod +x .husky/_/husky.sh
```

### Terraform Not Found

**Problem**: `terraform: command not found`

**Solution**:

```bash
# Install Terraform
brew install terraform  # macOS
# or download from https://www.terraform.io/downloads

# Verify installation
terraform version
```

### ESLint Errors Won't Auto-Fix

**Problem**: Some ESLint errors can't be auto-fixed.

**Solution**: Manually fix the errors before committing:

```bash
# See all errors
npm run lint

# Try auto-fix
npm run lint:fix

# Fix remaining errors manually
```

### Slow Commits

**Problem**: Pre-commit takes too long.

**Solution**:

```bash
# lint-staged only runs on staged files (fast)
# If still slow, check which files are staged:
git diff --cached --name-only

# Consider staging fewer files at once
```

---

## 🔧 Customizing Rules

### Add New File Types

Edit `.lintstagedrc.json`:

```json
{
  "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.css": ["prettier --write"], // Add CSS
  "*.py": ["black", "flake8"] // Add Python
}
```

### Change Prettier Rules

Edit `.prettierrc`:

```json
{
  "printWidth": 120, // Change line width
  "semi": false // Remove semicolons
}
```

### Disable Specific Rules

For TypeScript/JavaScript files, edit ESLint config:

```javascript
// packages/config-eslint/index.js
rules: {
  'prettier/prettier': 'off',  // Disable Prettier enforcement
  '@typescript-eslint/no-explicit-any': 'warn'  // Change to warning
}
```

---

## 📊 Benefits for AI-Assisted Development

### Consistency

- AI-generated code (Claude Code) is formatted to match human code
- No manual formatting needed after AI writes code

### Quality

- Automatic linting catches common mistakes
- Type errors caught before commit

### Terraform Safety

- Infrastructure code automatically formatted
- Reduces merge conflicts in `.tf` files

### Team Collaboration

- Everyone commits formatted code
- No "formatting-only" commits needed
- Cleaner git history

---

## 🎯 Best Practices

### 1. Commit Frequently

Small, frequent commits are faster to lint.

### 2. Stage Related Files

Group related changes in commits:

```bash
git add src/components/Button.tsx src/components/Button.test.tsx
git commit -m "feat: Add Button component with tests"
```

### 3. Fix Errors Before Staging

Run linters before staging:

```bash
npm run lint:fix
git add .
```

### 4. Don't Skip Hooks

Only use `--no-verify` for true emergencies.

### 5. Keep Dependencies Updated

```bash
npm update husky lint-staged prettier eslint
```

---

## 📚 Resources

- [Husky Documentation](https://typicode.github.io/husky/)
- [lint-staged Documentation](https://github.com/okonet/lint-staged)
- [Prettier Documentation](https://prettier.io/docs/en/)
- [ESLint Documentation](https://eslint.org/docs/latest/)
- [Terraform Format](https://www.terraform.io/cli/commands/fmt)

---

## 🚀 Quick Reference

| Task                 | Command                    |
| -------------------- | -------------------------- |
| Format all files     | `npm run format`           |
| Check formatting     | `npm run format:check`     |
| Format Terraform     | `npm run format:terraform` |
| Lint all code        | `npm run lint`             |
| Auto-fix lint errors | `npm run lint:fix`         |
| Test pre-commit      | `npx lint-staged`          |
| Skip pre-commit      | `git commit --no-verify`   |

---

**Last Updated**: 2025-11-14
**Version**: 1.0.0

✅ **Pre-commit hooks configured and ready to use!**
