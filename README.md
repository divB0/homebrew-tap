# Homebrew tap for GitVaulty

This is the official Homebrew tap for [GitVaulty](https://github.com/divB0/gitvaulty), Git-backed
secret access control for teams and agents.

## Install

```sh
brew install divB0/tap/gitvaulty
```

Upgrade to the latest published GitVaulty release with:

```sh
brew upgrade gitvaulty
```

The formula installs the pinned GitVaulty npm release with Homebrew's shared Node.js runtime.
GitVaulty's tested platform-specific SOPS dependency is installed with the package.

## Updates

The tap checks the npm registry on a schedule. When a new GitVaulty version is published, automation
updates the formula's exact tarball URL and SHA-256 and validates the installation before committing
the change.
