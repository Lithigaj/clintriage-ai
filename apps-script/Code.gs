function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];

  sheet.appendRow([
    new Date().toISOString(),
    data.patient_name,
    data.age,
    data.phone,
    data.symptoms,
    data.urgency_level,
    data.clinical_summary,
    data.detected_red_flags,
    data.suggested_action
  ]);

  const isUrgent = data.send_alert === true || String(data.send_alert).toLowerCase() === "true" || data.urgency_level === "URGENT_RED_FLAG";

  if (isUrgent) {
    const recipient = Session.getEffectiveUser().getEmail() || "YOUR_ALERT_EMAIL@example.com";
    MailApp.sendEmail({
      to: recipient,
      subject: "URGENT RED FLAG: " + data.patient_name + " (" + data.age + "y)",
      body: "Summary: " + data.clinical_summary + "\nRed Flags: " + data.detected_red_flags + "\nAction: " + data.suggested_action + "\nPhone: " + data.phone
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ status: "ok", alert_sent: isUrgent }))
    .setMimeType(ContentService.MimeType.JSON);
}