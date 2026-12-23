export function privatePageController(req, res, next) {
  if (req.query.access == "error") {
    throw new Error("This error was thrown on purpose to show the error page");
  }
  if (req.query.access !== "granted") {
    return next();
  }

  res.sendPrivateFile("example.html");
}
