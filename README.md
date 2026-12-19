# ClinTriage AI — Clinical Patient Intake & Red-Flag Router

An automated outpatient pre-visit intake and clinical triage pipeline built with **n8n**, **Google Gemini**, **Google Sheets**, and **Google Apps Script**. It captures patient symptoms through a web form, extracts structured urgency assessments via an LLM, logs every submission to a spreadsheet, and sends instant email alerts for acute red-flag cases.

![ClinTriage AI Workflow](assets/workflow-canvas.png)

## Architecture & Node Flow

1. **On form submission** (`n8n-nodes-base.formTrigger`): Collects `Patient Name`, `Age`, `Phone Number`, `Chief Complaint & Symptoms`, and optional `Duration & Existing Conditions`.
2. **Edit Fields** (`n8n-nodes-base.set`): Normalizes form inputs into `snake_case` fields (`patient_name`, `age`, `phone`, `symptoms`, `history`), defaulting empty history to `"None reported"`.
3. **Basic LLM Chain** + **Google Gemini Chat Model** (`models/gemini-3.1-flash-lite`): Evaluates the patient presentation and returns strict JSON containing `urgency_level`, `clinical_summary`, `detected_red_flags`, and `suggested_action`.
4. **Edit Fields1** (`n8n-nodes-base.set`): Parses the JSON output and merges it back with the original patient contact details.
5. **HTTP Request** (`POST`): Sends the structured triage payload (with `detected_red_flags` joined as a comma-separated string and a boolean `send_alert` flag) to a deployed Google Apps Script Web App (`doPost`).
6. **If** (`n8n-nodes-base.if`): Routes executions based on `urgency_level === "URGENT_RED_FLAG"` into two visual endpoints:
   * **Urgent Red-Flag Alert Sent** (true branch)
   * **Routine Queue Logged** (false branch)

## Repository Structure

```text
clintriage-ai/
├── README.md
├── workflow/
│   └── ClinTriage AI — Clinical Patient Intake & Red-Flag Router.json
├── apps-script/
│   └── Code.gs
└── assets/
    └── workflow-canvas.png
```

## Setup Instructions

### 1. Deploy the Google Apps Script Webhook
1. Create a new Google Sheet to serve as your triage log.
2. Add header columns in Row 1 of the first sheet:
   `Timestamp | Patient Name | Age | Phone | Symptoms | Urgency Level | Clinical Summary | Detected Red Flags | Suggested Action`
3. Go to **Extensions → Apps Script**, paste the contents of `apps-script/Code.gs`, and replace `"YOUR_ALERT_EMAIL@example.com"` if you want a custom fallback recipient email.
4. Click **Deploy → New deployment**, choose **Web app**, set **Execute as** to `Me` and **Who has access** to `Anyone`, and copy the generated `/exec` Web App URL.

### 2. Import & Configure the n8n Workflow
1. Open your n8n instance and import `workflow/ClinTriage AI — Clinical Patient Intake & Red-Flag Router.json`.
2. Open the **Google Gemini Chat Model** node and connect your own **Google Gemini (PaLM) API** credential.
3. Open the **HTTP Request** node and replace `"YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL"` with the `/exec` URL from Step 1.
4. Save and activate/publish the workflow, then submit a test entry using the **On form submission** form URL.

## Caveats & Security Notes
* **No secrets committed:** API keys and live `/exec` endpoints are stripped from this repository. Do not commit personal credentials or patient data.
* **JSON parsing:** The `Edit Fields1` node calls `JSON.parse($json.text)` directly. If the LLM wraps output in markdown code fences (` ```json `), add a stripping step or structured output parser before parsing.
* **Prototype disclaimer:** This workflow is an automation prototype for intake organization and alerting—it is not a certified medical device or a substitute for clinical judgment.   

