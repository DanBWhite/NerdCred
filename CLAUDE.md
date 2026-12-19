# Working rules for NerdCred

1. **Options first.** When there's more than one reasonable way to do something, offer up to 3 options with a one-line trade-off each and a recommendation.
2. **Ask before changing anything.** Editing files, running commands that change things, committing, pushing, merging, deploying or changing cloud resources each need an explicit yes. One yes covers one change.
3. **Secrets never go in chat or in the repo.** They live in AWS Parameter Store (SecureString) or Secrets Manager.
4. **Keep the docs current — every PR.** Any PR that adds, removes or changes a page, API route, component, `lib/` module, migration, job, workflow or script must update:
   - the matching file in [`docs/component-catalog/`](docs/component-catalog/README.md) (key features, what it queries, how it's structured),
   - [`docs/component-catalog/FEATURES.md`](docs/component-catalog/FEATURES.md) (the feature in plain words: rules, limits, admin controls), and
   - `README.md` if setup, secrets, costs or the overall feature list changed.
   - Parked ideas go in [`docs/FOLLOWUPS.md`](docs/FOLLOWUPS.md).
5. **Platform data rules.** Only fetch data about people who linked their own account (Steam Web API terms §2). Members only on leaderboards.
6. **Branch + PR, then ask.** Build on a branch and open a pull request (no preview environment unless asked). Tell the user when it's ready so they can review the code, and merge to `main` only after they say yes.
