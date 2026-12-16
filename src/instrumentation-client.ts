function formatClientError(error: unknown) {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { message: String(error) };
}

window.addEventListener("error", (event) => {
  console.error("[client:error]", {
    ...formatClientError(event.error ?? event.message),
    source: event.filename,
    line: event.lineno,
    column: event.colno,
  });
});

window.addEventListener("unhandledrejection", (event) => {
  console.error("[client:unhandled-rejection]", formatClientError(event.reason));
});
