# 개인정보 처리 방침 · Privacy policy

[한국어](#한국어) · [English](#english)

이 문서는 Process GPT Lite 데스크톱 앱(이 저장소의 코드)이 무엇을 어디로 보내는지 설명합니다. 앱이 띄우는 웹 앱과 그 데이터는 앱이 연결한 Lite 서버의 것이며, 그 서버를 운영하는 회사의 개인정보 처리 방침을 따릅니다.
This document describes what the Process GPT Lite desktop app (the code in this repository) sends where. The web app it shows, and that web app's data, belong to the Lite server it is connected to and fall under the privacy policy of whoever operates that server.

---

## 한국어

### 요약

- 앱은 **사람이 고른 Lite 서버**와 그 서버가 알려 준 **로그인 화면**(그 서버의 Supabase 로그인 주소, Google 계정 화면)에만 스스로 연결합니다.
- 앱 자체는 사용 통계 · 오류 보고 · 광고 · 자동 업데이트 확인을 어디로도 보내지 않습니다. 앱 개발사(UENGINE Inc.)의 서버로 전송하는 데이터도 없습니다.
- 그 밖의 연결은 사용자가 요청하거나 켠 기능에서 발생합니다. 자세한 내용은 아래에 기능별로 설명합니다.
- 끄는 방법: 로컬 에이전트와 이 PC의 브라우저는 웹 화면의 설정 › 계정 › 「내 컴퓨터의 에이전트」에서 끄거나 연결을 끊습니다. 로그아웃하면 이 컴퓨터의 연결도 끊깁니다.

### 1. 서버 고르기와 연결

- 처음 실행할 때 입력한 서버 주소로 `<주소>/api/config`를 호출해 해당 주소가 Lite 서버인지 확인합니다. 서버에 연결하지 못했을 때는 연결 실패 화면에서 20초마다 다시 확인합니다.
- 서버에 접근 암호(basic auth)가 있으면 그 암호를 그 서버로만 보냅니다.
- 창 안에서는 그 서버의 화면과 로그인 화면만 열립니다. 다른 웹 주소와 메일 링크는 운영체제의 기본 브라우저 · 메일 앱으로 넘깁니다. 이후 처리는 해당 프로그램의 방침을 따릅니다.

### 2. 웹 앱이 쓰는 권한

- 알림 · 마이크 · 카메라 · 클립보드 · 전체 화면은 고른 서버의 화면에만 허용합니다.
- 회의 중 화면을 공유할 때 macOS 15 이상에서는 운영체제의 선택 창을 띄우고, 그 밖의 시스템에서는 첫 번째 화면 전체를 공유합니다. 공유는 웹 앱에서 사용자가 화면 공유를 눌렀을 때만 시작합니다.
- 음성 · 영상 · 화면은 웹 앱의 회의 기능이 그 서버와 회의 참가자에게 보냅니다. 이 처리는 서버의 웹 앱에서 수행합니다.
- 서버에서 내려받는 파일은 이 컴퓨터의 「다운로드」 폴더에 저장합니다.

### 3. 로컬 에이전트 (내 컴퓨터의 Claude Code · Codex)

앱 안에서 로그인하면 이 컴퓨터가 사용자의 기기로 서버에 연결됩니다(기본으로 켜져 있으며, 설정에서 끌 수 있습니다).

- 서버로 나가는 WebSocket 하나(`<서버>/api/local-agents/link`)를 엽니다. 이 컴퓨터에는 포트를 열지 않습니다.
- 서버에 알리는 정보는 다음과 같습니다: 기기 이름(이 컴퓨터의 호스트 이름, 최대 60자), 운영체제 종류, 앱 버전, 설치된 CLI(Claude Code · Codex)와 그 버전 · 로그인 여부, 이 컴퓨터의 실행 설정.
- 단계나 채팅을 실행하면 서버에서 받은 작업 폴더(git)에서 사용자의 CLI를 실행하고 결과를 커밋해 같은 서버로 올립니다. 실행 중인 터미널 화면과 CLI의 대화 기록은 서버로 전달되며, 해당 작업을 볼 수 있는 사용자에게 표시됩니다.
- CLI가 화면을 띄운 채 멈춰 있으면(처음 실행 화면 · 일하는 중의 물음), 서버는 이미 전달된 터미널 화면의 마지막 60줄까지를 회사가 정한 AI 모델에 보내 어떤 화면인지 묻습니다. 키 · 토큰 모양의 글자는 보내기 전에 가립니다. 안내 화면이면 서버가 키를 대신 누르고, 무엇을 왜 눌렀는지 대화에 남깁니다. 로그인 · 결제 · 약관 동의 · 계정 바꾸기 · 삭제 · 외부 전송 · 도구 사용 허락은 누르지 않고 사용자에게 알립니다.
- Claude Code · Codex는 사용자가 설치하고 로그인한 프로그램입니다. 그 프로그램이 모델 제공자(예: Anthropic, OpenAI 또는 회사의 모델 게이트웨이)와 주고받는 내용은 그 프로그램과 제공자의 방침을 따릅니다. 앱은 사용자의 설정을 그대로 사용합니다.
- 앱이 열어 둔 로컬 통로(해당 사용자만 열 수 있는 유닉스 소켓 · Windows 이름 있는 파이프)는 이 앱이 띄운 CLI의 도구(MCP)만 사용합니다.

### 4. 이 PC 의 브라우저

웹 화면의 설정에서 「브라우저 작업은 이 PC에서」를 켜 두었을 때(기본: 내가 시킨 작업만), 서버의 브라우저 에이전트가 하는 사이트 작업을 이 컴퓨터의 숨은 창에서 실행합니다.

- 그 창은 에이전트가 여는 웹사이트에 연결합니다. 작업하는 동안 그 창의 화면과 그 창에서 받은 파일(50MB까지)을 서버로 보내고, 받은 파일은 보낸 뒤 이 컴퓨터에서 지웁니다.
- 작업에 필요하면 그 창의 페이지를 PDF 로 만들어(50MB까지) 서버로 보냅니다. 비밀번호 · 카드 번호 같은 비밀 칸은 PDF 에 그리지 않습니다.
- 작업하는 동안 「이 PC에서 보기」로 보인 창에서 사용자가 마우스로 누른 단추 · 링크의 이름과 그 둘레의 글, 페이지 제목과 주소를 서버로 보냅니다(사용자가 보여 준 방법을 다음 작업에 쓰기 위한 것). 누른 키 · 입력한 글 · 칸의 값은 보내지 않으며, 로그인 화면 · 입력란에서 누른 것은 보내지 않습니다.
- 서버 보관함의 비밀 값은 입력란에 넣을 때 한 번만 받고 저장하지 않습니다. 해당 창에서 사용자가 직접 입력한 로그인 정보는 이 컴퓨터에만 남고 서버로 보내지 않습니다.
- 그 창은 이 컴퓨터의 파일을 열지 않으며, 사이트에 카메라 · 마이크 · 화면 · 위치 · 알림 · 클립보드 읽기를 허용하지 않습니다.
- 앱 창에서 Google 로 로그인해 두었고 그 창(이 PC 의 브라우저)에 Google 로그인이 없으면, 사용자가 시킨 작업(사람이 있는 작업)을 시작할 때 앱 창의 Google 로그인 쿠키(도메인이 google.com 이나 그 아래인 것만)를 이 컴퓨터 안에서 복사합니다. 복사할 때마다 Google 계정 화면(accounts.google.com)에 앱 창의 쿠키로 계정 목록을 물어, 계정이 하나뿐이고 그 이메일이 Lite 계정의 이메일과 같을 때만 복사합니다(그 이메일은 비교에만 쓰고 저장하지 않습니다). 쿠키는 서버로 보내지 않으며, Lite 서버 · 회사 로그인(Supabase)의 쿠키는 옮기지 않습니다. 그 뒤 에이전트가 여는 Google 사이트(NotebookLM · Drive · Gmail 등)는 로그인된 채 열리고, 작업 중 그 화면은 위와 같이 서버로 갑니다. 그 창에서 사람이 직접 한 Google 로그인은 덮어쓰지 않습니다.
- 그 창의 로그인(옮겨 온 것이든 사람이 직접 한 것이든)은 이 PC 에 남아 이후의 작업에도 쓰입니다 — 「브라우저 작업은 이 PC에서」를 「모두」로 두었다면 사람이 없는 작업(프로세스 단계 · 예약 실행)도 포함합니다. 앱에서 로그아웃해도 남으며, 그 창에서 Google 을 로그아웃해야 지워집니다. 옮겨 온 로그인은 앱 창과 같은 Google 세션이라 그 창에서 Google 을 로그아웃하면 앱 창의 Google 로그인도 끝날 수 있습니다.

### 5. 내 PC 폴더 · 스킬 올리기와 작업본

- 폴더는 사용자가 운영체제의 폴더 선택 창에서 선택하거나 채팅 카드에서 「올리기」 · 「등록」을 누른 뒤에만 업로드됩니다. 올리기 전에 파일 수와 크기를 보여 주고 한 번 더 묻습니다.
- 비밀이 들어 있을 만한 파일(`.env`, 열쇠 모양의 글 등), 개인 설정, 50MB가 넘는 파일, 링크 · 내부 저장소는 기본적으로 제외하고 올립니다. 찾은 비밀의 값은 화면 · 로그 · 서버 어디에도 보내지 않습니다.
- 고른 폴더의 경로는 이 컴퓨터의 설정 파일에만 있고 서버에는 폴더 이름만 전송합니다.
- 작업본(「이 PC 에서 작업」)은 앱 데이터 폴더 안에 받고, 수정한 내용을 같은 서버로 올립니다.

### 6. 이 컴퓨터에 남기는 것

- 설정 파일 `desktop-settings.json`에는 서버 주소, 최근 서버 목록, 창 위치, 언어 · 테마, 선택한 폴더 · 작업본의 기록을 저장합니다. 접근 암호, 로그인 세션, 기기 토큰은 운영체제 키체인(macOS 키체인, Windows DPAPI, Linux 키링)으로 암호화해 둡니다. 패키징한 앱은 디스크의 쿠키도 같은 방법으로 암호화합니다.
- 로컬 에이전트의 작업 폴더 · 실행 기록 · 보낼 메시지함, 업로드한 폴더의 그림자 저장소, 이 PC의 브라우저 프로필이 남습니다.
- 위치: macOS `~/Library/Application Support/Process GPT Lite`, Windows `%APPDATA%\Process GPT Lite`. 앱을 삭제해도 남으므로 모두 삭제하려면 이 폴더를 삭제합니다.

### 7. 이 컴퓨터의 설정을 바꾸는 것

- **Claude Code 의 폴더 신뢰**: 로컬 에이전트가 앱 데이터 폴더 안에 만든 작업 폴더를 Claude Code의 설정 파일(`~/.claude.json`, 또는 `CLAUDE_CONFIG_DIR`에 있는 설정 파일)에 「신뢰한 폴더」로 기록합니다(`projects[<폴더>].hasTrustDialogAccepted`). 사용자가 Claude Code의 신뢰 확인 창에서 「예」를 누른 것과 같은 기록이며, 앱의 작업 폴더에만 기록합니다. 기록할 때는 Claude Code와 같은 잠금(`<설정 파일>.lock`)을 잡아, 동시에 저장되는 다른 설정이 사라지지 않게 합니다. Codex의 신뢰, Claude Code의 훅과 권한 확인 방식, 처음 실행 화면을 건너뛰는 값(환경변수 `IS_DEMO=1`)은 실행할 때마다 그 실행에만 전달하며, 사용자의 설정 파일에는 기록하지 않습니다.
- **설치 프로그램(Windows)**: 현재 사용자에게만 설치하고(관리자 권한 없음), 시작 메뉴 · 바탕 화면 바로 가기와 제거 프로그램을 등록합니다. 시작할 때 자동으로 실행되도록 등록하지 않습니다.

### 8. Electron(Chromium)

앱은 Electron으로 만들었습니다. Windows · Linux에서는 Chromium의 맞춤법 검사 사전 파일을 Google의 배포 서버에서 받을 수 있습니다. 사전 파일만 받고, 입력한 텍스트는 보내지 않습니다.

### 문의

[GitHub Issues](https://github.com/uengine-oss/process-gpt-lite-desktop/issues) — 이 앱에 관한 문의를 받습니다. 서버에 저장된 데이터는 그 서버를 운영하는 회사에 문의합니다.

---

## English

### Summary

- On its own, the app connects only to **the Lite server the person chooses** and the **sign-in pages** that server names (its Supabase sign-in address, and Google's account pages).
- The app itself sends no usage statistics, crash reports, ads or update checks anywhere. Nothing goes to servers of the app's developer (UENGINE Inc.).
- Any other connection comes from a feature the person uses or turns on; each is listed below.
- To turn things off: local agents and this PC's browser are switched off, or this computer disconnected, in the web app's Settings › Account › "Agents on my computer". Signing out disconnects this computer too.

### 1. Choosing and reaching the server

- The address entered on first start is checked by loading `<address>/api/config` to make sure it is a Lite server. When the server cannot be reached, the offline page tries it again every 20 seconds.
- A server's access password (basic auth), if it has one, is sent to that server only.
- The window opens only that server's pages and the sign-in pages. Other web addresses and mail links are handed to the system's default browser or mail app, whose own policies then apply.

### 2. Permissions the web app uses

- Notifications, microphone, camera, clipboard and full screen are granted to the chosen server's pages only.
- Screen sharing in meetings shows the system's picker on macOS 15 and later; elsewhere it shares the whole first screen. It starts only when the person clicks screen sharing in the web app.
- Voice, video and screen go, through the web app's meeting feature, to that server and the meeting's participants — that is the server's web app at work.
- Files downloaded from the server are saved in this computer's Downloads folder.

### 3. Local agents (the person's Claude Code · Codex)

After signing in inside the app, this computer is connected to the server as that person's device (on by default; can be switched off in settings).

- The app opens one outgoing WebSocket (`<server>/api/local-agents/link`). It opens no port on this computer.
- It tells the server: the device name (this computer's host name, up to 60 characters), the operating system, the app version, which CLIs (Claude Code, Codex) are installed with their versions and whether they are signed in, and this computer's run settings.
- When it runs a step or a chat, it runs the person's CLI in a work folder (git) received from the server, commits the result and pushes it to the same server. The running terminal's screen and the CLI's conversation are relayed to the server and shown to the people who can see that work.
- When the CLI sits on a screen without going on (a first-run screen, or a question while it works), the server sends up to the last 60 lines of the terminal screen it already received to the AI model the company set, to ask what the screen is. Text shaped like a key or token is masked first. On a guidance screen the server presses the key and leaves what it pressed and why in the conversation. Signing in, paying, accepting terms, switching accounts, deleting, sending outside and tool permissions are never pressed: the person is told instead.
- Claude Code and Codex are programs the person installed and signed in to. What they exchange with their model provider (e.g. Anthropic, OpenAI, or a company model gateway) follows those programs' and providers' policies; the app uses the person's own settings.
- A local channel the app opens (a Unix socket only that user can open; a named pipe on Windows) is used only by the tools (MCP) of the CLIs the app starts.

### 4. This PC's browser

When "Browser tasks on this PC" is on in the web app's settings (default: only tasks I ask for), the server's browser agent does its website tasks in a hidden window on this computer.

- That window connects to the websites the agent opens. During a task the window's screen and files downloaded in it (up to 50 MB) are sent to the server; downloaded files are then deleted from this computer.
- When a task needs it, the window's page is made into a PDF (up to 50 MB) and sent to the server. Secret fields such as passwords and card numbers are not drawn in the PDF.
- While a task runs, when the person presses a button or link by mouse in a window shown on this PC ("Show on this PC"), its name, the words around it and the page's title and address are sent to the server, so that later tasks can follow what the person showed. Keys, typed text and field values are never sent, nor any press on a sign-in page or in a field.
- A secret from the server's vault is received once, when it is typed into a field, and not stored. Sign-ins the person types into that window themselves stay on this computer and are not sent to the server.
- That window opens no files of this computer and gives websites no camera, microphone, screen, location, notifications or clipboard reading.
- When the person signed in to the app's window with Google and that window (this PC's browser) has no Google sign-in of its own, the app copies the window's Google sign-in cookies (only those whose domain is google.com or under it) into it, inside this computer, when a task the person asked for (one they are there for) starts. Each time, it first asks Google's account page (accounts.google.com), with the window's cookies, which accounts the window is signed in to, and copies only when there is exactly one and its email is the Lite account's email (the email is only compared, never stored). The cookies are not sent to the server, and the Lite server's and the company sign-in's (Supabase) cookies are not copied. Google sites the agent then opens (NotebookLM, Drive, Gmail and the like) open signed in, and during a task their screens go to the server as above. A Google sign-in the person made in that window themselves is never overwritten.
- Sign-ins in that window (copied or made by hand) stay on this PC and are there for later tasks too — with "Browser tasks on this PC" set to "all", also tasks nobody watches (process steps, scheduled runs). Signing out of the app leaves them; signing out of Google in that window removes them. A copied sign-in is the same Google session as the app window's, so signing out of Google in that window may end the app window's Google sign-in too.

### 5. Uploading folders and skills from this PC; working copies

- A folder is uploaded only after the person picks it in the system's folder dialog, or presses "Upload" / "Register" on a chat card; before the first upload the app shows the number and size of files and asks once more.
- Files that may hold secrets (`.env`, key-shaped text and the like), personal settings, files over 50 MB, links and nested repositories are left out by default. The value of a secret found is never shown, logged or sent.
- The picked folder's path stays in this computer's settings file; the server gets only the folder's name.
- Working copies ("Work on this PC") are kept inside the app's data folder, and changes are pushed to the same server.

### 6. What stays on this computer

- The settings file `desktop-settings.json`: server address, recent servers, window position, language and theme, records of picked folders and working copies. The access password, the sign-in session and the device token are encrypted with the operating system's keychain (macOS Keychain, Windows DPAPI, Linux keyring). Packaged apps encrypt cookies on disk the same way.
- The local agents' work folders, run records and outbox; the shadow repositories of uploaded folders; this PC's browser profiles.
- Location: macOS `~/Library/Application Support/Process GPT Lite`, Windows `%APPDATA%\Process GPT Lite`. Uninstalling leaves it; delete the folder to remove everything.

### 7. Changes to this computer's configuration

- **Claude Code folder trust**: work folders the local agent creates inside the app's data folder are recorded as trusted in Claude Code's configuration file (`~/.claude.json`, or the one in `CLAUDE_CONFIG_DIR`) — `projects[<folder>].hasTrustDialogAccepted`, the same record Claude Code writes when the person accepts its trust dialog — and only for the app's own work folders. The app takes the same lock Claude Code uses (`<configuration file>.lock`) while it writes, so settings saved at the same moment are not lost. Codex's trust, Claude Code's hooks and permission mode, and the value that skips the first-run screens (the environment variable `IS_DEMO=1`) are given to each run only and are not written to the person's configuration files.
- **Installer (Windows)**: installs for the current user only (no administrator rights) and registers Start menu and desktop shortcuts and an uninstaller. Nothing is registered to start automatically.

### 8. Electron (Chromium)

The app is built with Electron. On Windows and Linux, Chromium's spellchecker may download its dictionary files from Google's servers; only the dictionary is downloaded, no typed text is sent.

### Contact

[GitHub Issues](https://github.com/uengine-oss/process-gpt-lite-desktop/issues) — about this app. For data stored on a server, contact whoever operates that server.
