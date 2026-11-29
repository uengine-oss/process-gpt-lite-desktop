# Code signing policy

> Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org)

**Status:** the project is preparing its application to the SignPath Foundation open source program. Until the application is approved and the signing workflow is switched on, Windows releases are not code-signed (SmartScreen asks once — see the [README](README.md#installing)). No release is described as signed before it actually is.

[한국어 요약](#한국어-요약)

## What is signed

| Artifact | Signed with | Notes |
|---|---|---|
| `Process GPT Lite.exe` — the app's executable inside the Windows package | SignPath Foundation certificate (Authenticode) | signed before the installer is built, so the installed copy is signed too |
| `Process-GPT-Lite-<version>-win-x64-setup.exe` — the Windows installer | SignPath Foundation certificate (Authenticode) | the file people download |

Not signed with this project's certificate:

- Binaries of upstream open source projects shipped inside the package — Electron's own DLLs, the prebuilt binaries of node-pty (`*.node`, `winpty-agent.exe`, `winpty.dll`) and Microsoft's ConPTY (`conpty.dll`, `OpenConsole.exe`, already signed by Microsoft). They stay exactly as their projects publish them.
- The uninstaller that the installer writes (`Uninstall Process GPT Lite.exe`): electron-builder makes it inside the installer build, where no signing request is made.
- The macOS packages. They are signed ad hoc during the build and are not notarized (notarization requires a paid Apple Developer ID).

The artifact configurations SignPath uses are kept in this repository: [`.signpath/artifact-configurations/`](.signpath/artifact-configurations). They pin each file's name and require its metadata — *product name* `Process GPT Lite` and *product version* equal to the version being released (`package.json`).

## How a signed release is made

1. All code, build scripts and CI configuration live in this repository. Packages are built only by [`.github/workflows/build.yml`](.github/workflows/build.yml) on GitHub-hosted runners, from a clean checkout, without caches.
2. A maintainer tags a commit on `main` with `v<version>` (the tag must equal `version` in `package.json`; the workflow checks it).
3. The workflow builds and tests the app, uploads the unsigned executable as a GitHub Actions artifact and submits it to SignPath ([`signpath/github-action-submit-signing-request`](https://github.com/SignPath/github-action-submit-signing-request)). SignPath verifies the origin of the artifact — repository, branch or tag, commit and workflow run.
4. An **approver** reviews the signing request in SignPath and approves or denies it. Every signing request needs a manual approval. The approver checks that the request comes from this repository's workflow, for a release tag on `main`, that CI passed, and that the version and changes are the ones meant for release.
5. The signed executable goes back into the package, the installer is built from it and submitted the same way (a second request, approved the same way).
6. The workflow attaches the signed installer and the macOS packages to a draft GitHub release, which a maintainer publishes.

Builds of pull requests and of branches are never signed.

## Team roles

All team members use multi-factor authentication for GitHub and for SignPath.

| Role | Who | Responsibility |
|---|---|---|
| Authors (committers) | [@jinyoung](https://github.com/jinyoung) | may change the source code without further review |
| Reviewers | [@jinyoung](https://github.com/jinyoung) | review every change proposed by people who are not committers (pull requests) before it is merged |
| Approvers | [@jinyoung](https://github.com/jinyoung) | approve each signing request in SignPath; trusted by the whole team to decide whether a release may be signed |

Changes to the build — `.github/workflows/`, `.signpath/`, `package.json`, `package-lock.json`, `electron-builder.yml` and `scripts/` — are reviewed with special care, since they decide what ends up in a signed binary. The `main` branch and the `v*` tags are protected against force pushes and deletion.

## Privacy

See the [privacy policy (PRIVACY.md)](PRIVACY.md). In short: the app connects to the Lite server the person chooses and that server's sign-in pages; it sends nothing to any other system unless the person asks for it (for example, a website task in this PC's browser, or a folder upload they confirm). It sends no usage statistics, crash reports or update checks.

The app shows the web app of the Lite server it is connected to; that web app and its data fall under the privacy policy of whoever operates the server. The person's own Claude Code and Codex, when the local agents run them, follow those programs' and their providers' policies.

## System changes and uninstalling

- The Windows installer installs for the current user only, without administrator rights, and creates Start menu and desktop shortcuts and an uninstaller (Settings › Apps › Installed apps). Nothing is set to start automatically.
- The local agents mark the work folders the app creates (inside its own data folder) as trusted in Claude Code's configuration (`~/.claude.json`), as Claude Code's own trust dialog would — described in [PRIVACY.md](PRIVACY.md#7-changes-to-this-computers-configuration).
- The app's data stays in `%APPDATA%\Process GPT Lite` (Windows) or `~/Library/Application Support/Process GPT Lite` (macOS) after uninstalling, and can be deleted by hand.

## Keys, incidents and revocation

The project's members never hold the private key: it stays in SignPath's hardware security module and is used only through approved signing requests.

If a signed file, the build workflow, a member's account or a signing request is suspected to be compromised, the project stops signing and publishing, investigates, informs SignPath Foundation (support@signpath.io) and asks for revocation where needed. Reports to the project: private vulnerability reporting on GitHub ([Report a vulnerability](https://github.com/uengine-oss/process-gpt-lite-desktop/security/advisories/new)).

---

## 한국어 요약

- Windows의 앱 실행 파일(`Process GPT Lite.exe`)과 설치 파일(`…-win-x64-setup.exe`)을 SignPath Foundation 인증서로 서명합니다. Electron · node-pty · Microsoft ConPTY처럼 다른 오픈소스 프로젝트의 바이너리는 서명하지 않고 받은 그대로 둡니다. macOS 패키지는 임시(ad hoc) 서명만 합니다.
- 서명은 이 저장소의 `.github/workflows/build.yml`이 GitHub 호스트 러너에서 캐시 없이 만든 결과물 중 `main`의 커밋에 붙인 `v<버전>` 태그 빌드에만 적용합니다. PR · 브랜치 빌드는 서명하지 않습니다.
- 서명 요청마다 **승인자**가 SignPath에서 직접 승인해야 합니다(실행 파일 한 번, 설치 파일 한 번).
- 역할: 작성자 [@jinyoung](https://github.com/jinyoung), 검토자 [@jinyoung](https://github.com/jinyoung), 승인자 [@jinyoung](https://github.com/jinyoung). 모든 구성원은 GitHub와 SignPath에 다중 인증(MFA)을 사용합니다.
- 개인정보는 [PRIVACY.md](PRIVACY.md) — 앱은 사람이 고른 Lite 서버와 그 로그인 화면에만 스스로 연결하고, 사용 통계 · 오류 보고 · 업데이트 확인을 보내지 않습니다.
- 서명 키는 SignPath의 하드웨어 보안 모듈(HSM) 안에만 있습니다. 사고가 의심되면 서명과 배포를 멈추고 SignPath Foundation에 알립니다. 연락처: GitHub 의 비공개 보안 신고([Report a vulnerability](https://github.com/uengine-oss/process-gpt-lite-desktop/security/advisories/new)).
