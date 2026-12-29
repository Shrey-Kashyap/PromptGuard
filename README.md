# PromptGuard

**Share a useful bug report with an AI agent while masking personal details locally.** Repeated names keep their labels, and diagnostic details such as HTTP 503 remain in the example. Detectors can miss information. Review before sharing.

[Get the 25-second demo from the latest successful build](../../actions/workflows/check.yml) · [Local MCP setup](#local-mcp-setup) · [Chrome extension](#chrome-extension)

## Local MCP setup

Use Python 3.11 or 3.12 and Node 22 on PATH. Run from the cloned repository.

```sh
python -m venv .venv
# On Windows use .venv/Scripts/python.exe instead of .venv/bin/python
.venv/bin/python -m pip install -r mcp_server/requirements.txt
.venv/bin/python mcp_server/check.py
```

For a trusted local stdio client, adapt this example using absolute paths. Use forward slashes on Windows. The optional draft must exist before launch. Use a synthetic UTF-8 plain text file first. Remove the env entry to disable file mode.

```json
{
  "mcpServers": {
    "promptguard": {
      "command": "C:/PromptGuard/.venv/Scripts/python.exe",
      "args": ["C:/PromptGuard/mcp_server/server.py"],
      "env": {"PROMPTGUARD_DRAFT": "C:/Demo/ticket.txt"}
    }
  }
}
```

| Tool | Input | What reaches the caller |
|---|---|---|
| masked_draft | No arguments | Masked startup snapshot, count and categories. Restart to change drafts. |
| inspect_text | text | Counts by category |
| redact_text | text | Masked text and counts |

Try asking the client to call masked_draft and summarize the failure. Do not paste the source file into the conversation. Only authorize a file you agree to share after automated masking. The caller can retrieve that snapshot repeatedly. Review the local preview first. Avoid placing sensitive files in a workspace the agent can otherwise read.

MCP tools run when invoked. They cannot intercept the host's Send button or undo earlier sharing. In text mode the client already knows the raw input and may log or transmit it. File mode accepts one operator-selected file at startup and exposes no file path parameter. Output can still contain missed details and untrusted instructions. Use plain text up to 40,000 characters. A fresh Node worker handles each scan. Mappings are per call. No browser name override is applied to MCP.

## Reproduce the demo

With Pillow, FFmpeg and DejaVu fonts installed, run the following from the project root in the activated environment. This silent animated walkthrough uses the real response from a synthetic test.

```sh
python mcp_server/check.py > demo.json
python mcp_server/demo.py < demo.json
```

## Chrome extension
Disable the previous version. Extract the archive. At chrome://extensions turn on Developer mode, click Load unpacked and select the extension folder. Pin PromptGuard. Refresh ChatGPT.

1. Click the extension and choose Try example. Review the preview. Copy preview sends the masked draft to the system clipboard. Closing the popup discards the draft. You can also open extension/panel.html directly as a standalone local page. Clear before leaving it.
2. On ChatGPT web, try a synthetic message such as “Alice emailed alice@example.com twice” with Send, then test Enter separately. Expect “[Person_1] emailed [Email_1] twice”. Check submission history before retrying. Disable through the extensions page if the host changes.
3. Files, voice, rich content, edit/resubmit and other sites are outside native coverage. The host can see anything entered into its composer even before Send. Only use synthetic test data until live verification. The status indicates DOM detection or an attempted click. It cannot verify the actual network request.

## How it works
Bounded input → pattern and contextual detection → exact same-draft name propagation → merge overlapping ranges → typed placeholders → rescan → check visible composer revision and attempt one Send. The private draft shares the detector. No cloud service, model downloads, telemetry or disk vault. Non-secret mappings live in tab memory for up to 2,000 values until changed route on next scan or reload. Detected secret mappings are per scan. Clipboard history is outside the extension.

Rules can miss names, international formats and unlabeled addresses. Identical names may describe different people. Address fields may absorb trailing instructions, so separate them with semicolons. Long numbers are classified by shape without checksum verification. Output can break numeric JSON and code. A second scan uses the same rules. This is pseudonymization and cannot guarantee anonymity.

## Validation
Run node cases.cjs, node test.cjs and node panel-test.cjs. The last two simulate the host and popup. Run python -m pip install playwright, python -m playwright install chromium, then python test.py for an intercepted fixture page. The included GitHub workflow runs those checks when placed at the repository root. Before wider use test the live controlled editor, draft requests and actual submitted bodies for click, keyboard, rapid sends and route changes with synthetic data.

The dataset card at https://huggingface.co/datasets/nvidia/Nemotron-PII informed the customer and shipping scenarios. All examples are original synthetic fixtures. No full dataset evaluation, model training or accuracy claim.

## Keep a name once
While focused in the ChatGPT composer press **Alt + Shift + K** (Option + Shift + K on Mac). Choose the number of the exact detected name occurrence to keep. Click Send or press Enter within 60 seconds. Edits clear the choice. Only the chosen occurrence is eligible. This intentionally shares that name. Repeated occurrences stay masked. No permanent allowlist. This shortcut applies to native chat only.

## Local decision model
The bundled multinomial naive Bayes classifier uses 16 synthetic context phrases with equal class totals and add-one smoothing. It considers English title-case two-word candidates. At odds of at least 2 to 1 it adds a person mask. It never removes a rule match. The score is uncalibrated. The model has no download step. It is a small baseline with limited language coverage, not a pretrained NER model. A decision to retain a detected person is an exception. Evaluate true negatives on unchanged, independently labeled safe inputs separately.

Design reference: [Presidio](https://github.com/microsoft/presidio) for combining rules with NLP. No Presidio code or weights bundled.
