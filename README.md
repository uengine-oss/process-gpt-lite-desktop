# Process GPT Lite Desktop

[한국어](#한국어) · [English](#english)

---

## 한국어

Process GPT Lite 서버 하나를 창 하나로 여는 데스크톱 앱(Electron)입니다. 앱에는 Lite 서버 · 웹 앱 · 데이터베이스가 들어 있지 않습니다. 처음 실행할 때 선택한 서버(회사 주소 `https://<회사>.process-gpt.io/lite` 또는 이 컴퓨터에 설치한 Lite `http://localhost:18080`)의 웹 화면을 그대로 띄웁니다.

창을 띄우는 기능 외에도 브라우저만으로는 할 수 없는 일을 이 컴퓨터에서 수행합니다.

- **알림 · 트레이** — 웹 앱의 알림은 시스템 알림으로, 기다리는 카드 수는 Dock · 작업 표시줄 · 트레이 아이콘의 숫자로 보여 줍니다.
- **로컬 에이전트** — 프로세스의 단계와 채팅을 이 컴퓨터에 설치된 사용자의 Claude Code · Codex로 실행합니다. 사용자의 로그인과 설정을 그대로 사용합니다. 단계에 정해 둔 템플릿 폴더는 작업 폴더 안에 읽기 전용으로 받아 둡니다(0.2.12).
- **이 PC 의 브라우저** — 서버의 브라우저 에이전트가 하는 사이트 작업을 이 컴퓨터의 숨은 창에서 실행합니다.
- **내 PC 폴더 올리기 · 작업본** — 사용자가 선택하고 확인한 폴더만 Lite의 공유 폴더로 올리고, 공유 폴더의 변형을 이 컴퓨터에서 수정합니다.

자세한 구조와 동작은 [docs/DEVELOPER-NOTES.ko.md](docs/DEVELOPER-NOTES.ko.md)에 있습니다.

### 내려받기

[Releases](https://github.com/uengine-oss/process-gpt-lite-desktop/releases/latest)에서 내려받습니다. 이 저장소로 옮기기 전의 버전(0.2.8까지)은 [Process GPT Lite 저장소의 `desktop-v*` 릴리스](https://github.com/uengine-oss/process-gpt-lite/releases)에 있습니다.

| 컴퓨터 | 파일 |
|---|---|
| Mac (Apple Silicon: M1 이후) | `Process-GPT-Lite-<버전>-mac-arm64.dmg` (또는 `.zip`) |
| Mac (Intel) | `Process-GPT-Lite-<버전>-mac-x64.dmg` (또는 `.zip`) |
| Windows 10 · 11 (64비트) | `Process-GPT-Lite-<버전>-win-x64-setup.exe` |

Mac이 어느 유형인지는 Apple(사과) 메뉴 › 이 Mac에 관하여의 「칩」(Apple M…이면 Apple Silicon) 또는 「프로세서」(Intel)에서 확인합니다.

### 설치

**Windows**

1. `…-win-x64-setup.exe`를 실행합니다. 설치 파일에 코드 서명이 아직 없으면 Microsoft Defender SmartScreen이 「Windows의 PC 보호」 창을 띄웁니다. 「**추가 정보**」를 누른 뒤 「**실행**」을 누릅니다. (SignPath Foundation의 무료 서명이 적용된 버전부터는 이 창이 줄어듭니다 — 아래 「코드 서명 정책」.)
2. 현재 사용자에게만 설치하므로 관리자 권한을 요청하지 않습니다. 기본 위치는 `%LOCALAPPDATA%\Programs\`이고 설치 화면에서 바꿀 수 있습니다. 시작 메뉴와 바탕 화면에 `Process GPT Lite`가 생깁니다.
3. 삭제할 때는 설정 › 앱 › 설치된 앱에서 `Process GPT Lite`를 제거합니다. 앱의 설정과 로그인(`%APPDATA%\Process GPT Lite`)은 남으므로 모두 삭제하려면 해당 폴더도 삭제합니다.

**macOS**

1. DMG를 열고 `Process GPT Lite`를 「응용 프로그램」 폴더로 끌어 놓습니다.
2. 처음 열면 「"Process GPT Lite"을(를) 열 수 없습니다 … 확인할 수 없습니다」 창이 뜹니다. Apple 개발자 서명과 공증을 하지 않고 임시(ad hoc) 서명만 적용한 앱이기 때문입니다. 「완료」를 누른 뒤 **시스템 설정 › 개인정보 보호 및 보안** 맨 아래의 「"Process GPT Lite"이(가) 차단되었습니다」 옆 「**그래도 열기**」를 누르고, 다시 묻는 창에서도 「그래도 열기」를 누릅니다. 암호나 Touch ID를 요청할 수 있습니다. 이 과정은 한 번만 진행하면 됩니다.
3. ZIP을 내려받았다면 압축을 풀고 앱을 「응용 프로그램」으로 옮긴 뒤 같은 방법으로 엽니다.
4. 삭제할 때는 「응용 프로그램」에서 앱을 휴지통으로 옮깁니다. 설정과 로그인은 `~/Library/Application Support/Process GPT Lite`에 남습니다.

설치하거나 업데이트한 뒤 처음 켤 때 「"Process GPT Lite"이(가) 키체인에 있는 "Process GPT Lite Safe Storage"…」 창이 뜹니다. 앱이 로그인 정보와 쿠키를 운영체제 키체인으로 암호화해 두기 때문입니다. 로그인 암호를 입력하고 「**항상 허용**」을 누르면 다음 업데이트까지 묻지 않습니다. 「허용」만 누르면 앱을 켤 때마다 여러 번 다시 묻습니다. Apple 개발자 서명이 없는 앱이라 업데이트할 때마다 한 번은 다시 묻습니다(까닭: [개발 노트](docs/DEVELOPER-NOTES.ko.md#macos-키체인-확인-창-process-gpt-lite-safe-storage)).

Apple 공증에는 유료 Apple Developer Program(Developer ID) 가입이 필요하므로 현재는 진행하지 않습니다.

**로컬 에이전트를 쓰려면** 해당 컴퓨터에 `git`(macOS는 처음 사용할 때 설치 여부를 묻습니다. Windows는 [Git for Windows](https://git-scm.com/download/win))과, 설치하고 로그인해 둔 `claude`(Claude Code) 또는 `codex`가 있어야 합니다.

### 코드 서명 정책

Windows 설치 파일과 앱 실행 파일은 [SignPath Foundation](https://signpath.org)의 오픈소스 무료 서명으로 서명할 예정입니다(신청 준비 중). 서명은 이 저장소의 GitHub Actions가 만든 결과물에 한해 승인자가 각 요청을 승인한 뒤에 이루어집니다. 역할 · 절차 · 범위는 [코드 서명 정책(CODE_SIGNING_POLICY.md)](CODE_SIGNING_POLICY.md)에 있습니다.

> Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org)

### 개인정보

앱 자체는 사용 통계 · 오류 보고 · 광고 · 자동 업데이트 확인을 보내지 않습니다. 사용자가 선택한 Lite 서버와 해당 서버의 로그인 화면에 연결하며, 사용자가 켠 기능을 통해 해당 서버와 데이터를 주고받습니다. 무엇을 어디로 보내는지에 대한 설명은 [PRIVACY.md](PRIVACY.md)에 있습니다.

### 직접 빌드하기

Node.js 22.12 이상과 npm, git이 필요합니다. macOS 패키지는 Mac에서, Windows 설치 파일은 Windows에서 만듭니다.

```bash
npm ci                      # Electron · electron-builder · node-pty (Electron 실행 파일은 처음 실행할 때 받습니다)
npm test                    # 단위 시험 (Windows 전용 시험은 다른 시스템에서 까닭을 달고 건너뜁니다)
npm start                   # 개발 실행 (npm run dev 는 개발자 도구를 켭니다)

npm run dist                # (Mac)     → release/Process-GPT-Lite-<버전>-mac-arm64.dmg · -mac-x64.dmg (· .zip)
npm run dist:win            # (Windows) → release/Process-GPT-Lite-<버전>-win-x64-setup.exe
npm run smoke -- "release/mac-arm64/Process GPT Lite.app" arm64   # 묶은 앱 확인 (Windows: release/win-unpacked x64)
npm run icon                # build/icon.svg → build/icon.png → resources/tray/*.png (Python Pillow, 아이콘을 바꿀 때만)
```

- 터미널에 `ELECTRON_RUN_AS_NODE=1`이 설정되어 있으면(VS Code 터미널 등) `env -u ELECTRON_RUN_AS_NODE npm start`로 실행합니다.
- 버전은 `package.json`의 `version`입니다(서버의 버전과 별도로 관리합니다).
- Lite 저장소를 함께 받아 두었다면 `PGL_LITE_DIR=<Lite 폴더> npm test`로, 이 앱에 포함된 사본(`src/runner/kit-places.json` · `secret-shapes.json`, 앱 화면 목록)이 Lite 서버 · 웹 앱의 것과 같은지도 확인합니다.

**CI** — [`.github/workflows/build.yml`](.github/workflows/build.yml)이 GitHub 호스트 러너에서 macOS(arm64 · x64)와 Windows(x64)를 빌드하고 시험합니다. `v*` 태그를 올리면 Windows 결과물을 SignPath로 서명하고(SignPath 설정이 있을 때만), 패키지를 첨부한 릴리스 초안을 만듭니다.

### 라이선스

[Apache License 2.0](LICENSE) — Copyright 2026 UENGINE Inc. ([NOTICE](NOTICE)). 이 라이선스는 이 데스크톱 앱에만 적용됩니다. 앱이 연결하는 Process GPT Lite 서버와 웹 앱은 별도 프로젝트이며 각자의 라이선스를 따릅니다.

---

## English

A desktop app (Electron) that opens one Process GPT Lite server in a window of its own. The app contains no Lite server, web app or database: on first start the person chooses a server — their company's address (`https://<company>.process-gpt.io/lite`) or a Lite installed on this computer (`http://localhost:18080`) — and the app shows that server's own web app.

Besides the window, it does on this computer what a browser tab cannot:

- **Notifications and tray** — the web app's notifications become system notifications; the number of waiting cards shows on the Dock, taskbar and tray icon.
- **Local agents** — process steps and chats run in the person's own Claude Code or Codex installed on this computer, with their own sign-in and settings. A step's template folders are placed, read only, inside its work folder (0.2.12).
- **This PC's browser** — the server's browser agent can do its website tasks in a hidden window on this computer.
- **Folders from this PC and working copies** — only folders the person picks and confirms are uploaded as Lite shared folders; variations of a shared folder can be edited here.

How it works in detail: [docs/DEVELOPER-NOTES.ko.md](docs/DEVELOPER-NOTES.ko.md) (Korean).

### Downloads

From [Releases](https://github.com/uengine-oss/process-gpt-lite-desktop/releases/latest). Versions up to 0.2.8, made before the move to this repository, are among the [`desktop-v*` releases of the Process GPT Lite repository](https://github.com/uengine-oss/process-gpt-lite/releases).

| Computer | File |
|---|---|
| Mac (Apple Silicon: M1 and later) | `Process-GPT-Lite-<version>-mac-arm64.dmg` (or `.zip`) |
| Mac (Intel) | `Process-GPT-Lite-<version>-mac-x64.dmg` (or `.zip`) |
| Windows 10 · 11 (64-bit) | `Process-GPT-Lite-<version>-win-x64-setup.exe` |

### Installing

**Windows**

1. Run `…-win-x64-setup.exe`. While the installer is not code-signed, Microsoft Defender SmartScreen shows "Windows protected your PC": click **More info**, then **Run anyway**. (Releases signed through SignPath Foundation's free program show this less — see "Code signing policy" below.)
2. It installs for the current user only, without administrator rights, by default under `%LOCALAPPDATA%\Programs\` (changeable in the installer), with Start menu and desktop shortcuts.
3. To uninstall: Settings › Apps › Installed apps › `Process GPT Lite` › Uninstall. The app's settings and sign-in stay in `%APPDATA%\Process GPT Lite`; delete that folder to remove everything.

**macOS**

1. Open the DMG and drag `Process GPT Lite` to Applications.
2. The first start says the app "cannot be opened … Apple could not verify" it: the app is signed ad hoc, without an Apple Developer ID and not notarized. Click Done, then **System Settings › Privacy & Security**, and at the bottom, next to "Process GPT Lite was blocked", click **Open Anyway** (and again in the dialog that follows; it may ask for your password or Touch ID). Once is enough.
3. From the ZIP: unpack, move the app to Applications, and open it the same way.
4. To uninstall: move the app to the Trash. Settings and sign-in stay in `~/Library/Application Support/Process GPT Lite`.

After installing or updating, the first start shows "Process GPT Lite wants to use your confidential information stored in "Process GPT Lite Safe Storage" in your keychain": the app encrypts its sign-in and cookies with the system keychain. Enter your login password and choose **Always Allow**, and it does not ask again until the next update. **Allow** alone asks again, several times, at every start. Without an Apple Developer ID signature, each update asks once more ([why](docs/DEVELOPER-NOTES.ko.md#macos-키체인-확인-창-process-gpt-lite-safe-storage), in Korean).

Notarization needs a paid Apple Developer Program membership (Developer ID), so the Mac packages are not notarized for now.

**For local agents** the computer needs `git` (macOS offers to install it on first use; on Windows, [Git for Windows](https://git-scm.com/download/win)) and `claude` (Claude Code) or `codex`, installed and signed in.

### Code signing policy

The Windows installer and the app's executable are to be signed through [SignPath Foundation](https://signpath.org)'s free code signing for open source (application in preparation). Only builds made by this repository's GitHub Actions are signed, each signing request after an approver's approval. Roles, process and scope: [Code signing policy (CODE_SIGNING_POLICY.md)](CODE_SIGNING_POLICY.md).

> Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org)

### Privacy

The app itself sends no usage statistics, crash reports, ads or update checks. It connects to the Lite server the person chooses (and that server's sign-in pages), and the features the person turns on exchange data with that server. What goes where: [PRIVACY.md](PRIVACY.md).

### Building

You need Node.js 22.12 or later with npm, and git. Build the macOS packages on a Mac and the Windows installer on Windows.

```bash
npm ci                      # Electron · electron-builder · node-pty (Electron's binary is fetched on first start)
npm test                    # unit tests (Windows-only tests are skipped elsewhere, with the reason)
npm start                   # development run (npm run dev opens the developer tools)

npm run dist                # (Mac)     → release/Process-GPT-Lite-<version>-mac-arm64.dmg · -mac-x64.dmg (· .zip)
npm run dist:win            # (Windows) → release/Process-GPT-Lite-<version>-win-x64-setup.exe
npm run smoke -- "release/mac-arm64/Process GPT Lite.app" arm64   # check a packed app (Windows: release/win-unpacked x64)
npm run icon                # build/icon.svg → build/icon.png → resources/tray/*.png (Python Pillow; only when the icon changes)
```

- If your terminal sets `ELECTRON_RUN_AS_NODE=1` (VS Code's, for one), start with `env -u ELECTRON_RUN_AS_NODE npm start`.
- The version is `version` in `package.json` (independent of the server's).
- With a Lite checkout at hand, `PGL_LITE_DIR=<Lite folder> npm test` also checks that the app's copies (`src/runner/kit-places.json`, `secret-shapes.json`, the list of app screens) match the Lite server's and web app's.

**CI** — [`.github/workflows/build.yml`](.github/workflows/build.yml) builds and tests macOS (arm64, x64) and Windows (x64) on GitHub-hosted runners. For a `v*` tag it has the Windows artifacts signed through SignPath (when SignPath is set up) and drafts a release with the packages.

### License

[Apache License 2.0](LICENSE) — Copyright 2026 UENGINE Inc. ([NOTICE](NOTICE)). The license covers this desktop app only; the Process GPT Lite server and web app it connects to are a separate project under their own license.
