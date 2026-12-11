export function currentTimeController(req, res) {
  const currentTime = new Date().toLocaleString();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  res.sendDynamicFile("current-time", {
    currentTime,
    timezone,
  });
}
