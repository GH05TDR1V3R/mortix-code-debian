# Mortix Code for Debian — user guide

This is the longer manual. For a shorter overview, badges, and a command table, start with the [README](../README.md). Architecture details live in [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. What you will have after setup

- A compiled agent in `dist/`
- A private `.env` file in the project or at `~/.config/mortix/.env` (that is `(your home directory)/.config/mortix/.env`)
- A terminal REPL, optionally available as the `mortix` command
- A web dashboard at `http://127.0.0.1:3333`

You can run with **only local Ollama**, or add optional cloud keys later.

## 2. Install Node.js and (optionally) Ollama

The installer can install Node.js 22 LTS for you if you are comfortable giving it `sudo`. To do it yourself:

```bash
node -v
npm -v
```

You want Node.js 22 or later. Follow the current Node.js Debian/Ubuntu instructions if you need to upgrade.

If you want local models, install [Ollama](https://ollama.com/download), start the service, and pull a model:

```bash
ollama pull llama3.2
ollama list
```

The default URL Mortix Code uses is `http://127.0.0.1:11434`.

Optional extras for media and reverse-engineering skills:

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg imagemagick
```

## 3. Install Mortix Code

Place the project in a folder you control, for example `/path/to/project`, then:

```bash
cd /path/to/project
chmod +x install.sh start.sh mortix uninstall.sh
./install.sh
```

What the installer does, in order:

1. Checks the Node.js major version and installs Node.js 22 LTS through NodeSource if it is below 22 (requires `sudo`).
2. Runs `npm install`.
3. Attempts `sudo npm install -g rea-agents` (a failure does not stop the install).
4. Compiles TypeScript with `npm run build`.
5. Marks `mortix` and `start.sh` executable.
6. Creates a symlink at `/usr/local/bin/mortix`.
7. Creates `~/.config/mortix/` and copies `.env.example` to `~/.config/mortix/.env` only if that file does not already exist.

Then edit the user config file and add only the values you use.

### Manual path (no global command)

```bash
npm install
npm run build
cp .env.example .env
# edit .env
./start.sh
```

## 4. First run — terminal

If the installer created the symlink:

```bash
mortix
```

From the project folder, you can also run:

```bash
./start.sh
# or:
npm start
```

Type a short task, for example:

```text
List the files in this folder and summarize what the project does.
```

Press Enter. The agent may call file tools, then answer in the terminal.

To run a single task as an argument:

```bash
mortix "Explain the scripts in package.json"
```

Stop the process with `Ctrl+C`.

## 5. First run — dashboard

While the process is running, open a browser on the same machine:

[http://127.0.0.1:3333](http://127.0.0.1:3333)

From the dashboard you can:

- Send a chat task
- Watch tool traces as they happen
- Pick a model from the providers that actually have credentials or a local daemon
- Drop a file for the agent to look at

The HTTP server binds `0.0.0.0` on port `3333`. Prefer `127.0.0.1` and do not forward or publish that port. There is no login screen.

## 6. Daily development loop

If you are editing the TypeScript sources, you can skip the compile step:

```bash
npm run watch
```

This runs `tsx src/index.ts`. For a production-like run, keep using `npm run build` followed by `mortix`, `./start.sh`, or `npm start`.

`./start.sh` will run `npm install` and `npm run build` automatically when `dist/` is missing, then exec the compiled entry.

Generated files usually land in `./workspace`. Uploads and logs stay on disk and are listed in `.gitignore`. To use another folder, set `MORTIX_WORKSPACE` to `(path to your workspace folder)`.

## 7. Configure providers

Restart the process after any change to `.env`.

Config can live in the project `.env`, in `~/.config/mortix/.env`, or in `~/.mortix/.env`. Those home paths expand to `(your home directory)/.config/mortix/.env` and `(your home directory)/.mortix/.env`.

### Local Ollama only (recommended)

Leave cloud keys empty. Keep `OLLAMA_URL` on localhost. Leave `OLLAMA_API_KEY` empty; the app uses a conventional local placeholder internally, not a cloud credential.

### Optional cloud failover

Fill in only the keys you have:

- `OPENROUTER_API_KEY` — (your OpenRouter API key)
- `GROQ_API_KEY` — (your Groq API key)
- `SAMBANOVA_API_KEY` — (your SambaNova API key)
- `HF_TOKEN` — (your Hugging Face token)

Empty values disable that provider. Never hardcode a key in source.

### Optional extras

- `UNSPLASH_ACCESS_KEY` / `PIXABAY_API_KEY` for image search tools
- `GITHUB_TOKEN` — (your GitHub personal access token)
- `MORTIX_CITY`, `MORTIX_LAT`, `MORTIX_LON` for the weather tool — (your city name), (your latitude), (your longitude)

## 8. Using skills

Markdown playbooks live in `skills/<name>/SKILL.md`. When your task matches a skill (for example a security review or a test-suite request), the skill manager can inject that text into the agent prompt.

Treat those skills as checklists for **authorized** work on projects you own or may test. They are not a go-ahead to scan or attack third-party systems.

You can add your own skill by creating a new folder under `skills/` with a `SKILL.md` file and restarting the agent.

## 9. Tools the agent can call

| Group | Typical actions |
| --- | --- |
| Files | Read, write, edit, and list project files |
| Shell | `run_command` in bash |
| REA | Analyze, decompile, inspect, search, and pass through a REA CLI if you have one installed |
| Media | Image, music, and speech helpers (extra system packages may be required) |
| Web | Search, fetch a page, and weather |

Review tool output before you accept file changes or run follow-up commands yourself.

The shell tools may consult `XDG_RUNTIME_DIR`. If that variable is unset, the public copy uses a generic fallback such as `/run/user/1000` (a typical first-user runtime directory on Linux), not a personal path.

## 10. Stopping, updating, and removing

- **Stop:** `Ctrl+C` in the terminal that started the agent.
- **Update dependencies:** `npm install` after you pull changes, then `npm run build`.
- **Remove the global command:** `./uninstall.sh` (removes `/usr/local/bin/mortix`).
- **Remove user config and keys:** `rm -rf ~/.config/mortix` — this deletes `(your home directory)/.config/mortix`.
- **Remove the app:** delete the project folder as well. `node_modules`, `dist`, `workspace`, and logs are local and should not be committed.

## 11. Safety checklist

- [ ] `.env` exists only on your machine and is not committed
- [ ] Dashboard is opened at `http://127.0.0.1:3333`
- [ ] Port `3333` is not published
- [ ] Ollama, if used, is a daemon you control
- [ ] Skills and REA tools are used only on authorized targets
- [ ] You review model-generated edits before you trust them

## 12. Getting more help

- [README.md](../README.md) — installation summary, command reference, FAQ
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the loop and router are built
- [Troubleshooting in the README](../README.md#troubleshooting--faq)
