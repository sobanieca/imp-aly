# Binaries on GitHub Releases, with a checksum

## Context

The owner installs the server with one command on a VPS. The release must give a binary per platform
at a fixed URL, and the install must check that the download is intact.

## Decision

**CI builds the binary per platform on a push to `main` when the version in `Cargo.toml` has no tag,
and publishes it with a SHA-256 file to a GitHub Release.**

- The version in `Cargo.toml` is the source of truth. `--version` prints it.
- The targets are Linux (musl, static) and macOS on x64 and arm64, and Android on arm64. Each Linux
  and macOS binary builds on a runner of
  its own platform with `cargo build --release --locked`, after `imp build --pwa` built the page of
  the console. The build of a Linux binary fails when `objdump -p` shows a `NEEDED` shared
  library. Each one runs a smoke test: start, register an app, send a record, query it, and
  serve the console.
- **Android has a binary of its own, for Termux.** Termux starts programs through Android's
  `linker64`, which refuses a static musl binary. The build uses Rust's `aarch64-linux-android` target
  and the Android NDK of the GitHub runner. CI runs the binary with `--version` in QEMU, with the
  `linker64` and libc of Android 16 from a pinned Google prebuilt. There is no x64 build for Android.
- The assets are `imp-aly-{linux|macos}-{x64|arm64}`, `imp-aly-android-arm64` and a `.sha256` file for
  each.
- `install.sh` detects the platform, downloads the latest asset and its checksum, and copies the
  asset to a temporary file in the install folder, by default `/usr/local/bin`. It checks the
  checksum of that file, sets its mode, and renames it to `imp-aly`. A rename in one folder is
  atomic, so a running server or a failed install never sees half a binary. GitHub Pages serves the
  script on the site, see [static-site-with-docs](static-site-with-docs.md).
- The workflow runs the pushes to `main` one after the other, in the concurrency group `release`
  with `cancel-in-progress: false`. So two quick pushes cannot both see that the tag is missing, and
  cannot both publish the same version. A pull request runs in a group of its own.
- The Pages job runs after the release. `cargo xtask build-site` writes `versions.json`
  with each released version and its data format, from `Cargo.toml` and `src/data_format.rs` of
  each tag.
  `imp-aly update` reads it. See [automatic-updates](automatic-updates.md).
- Every release stays on GitHub Releases, so the URL of each version stays valid.

## Consequences

- A release needs only a version bump in `Cargo.toml`. `Cargo.lock` must follow, so the build with
  `--locked` passes.
- A push with the same version builds nothing.
- The install and the update trust GitHub Releases and HTTPS. The SHA-256 file comes from the same
  release as the binary. So it finds a damaged download, but not a changed release.
