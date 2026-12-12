let cachedModule = null;

async function loadTokLeys() {
  if (!cachedModule) {
    cachedModule = await import("./index.mjs");
  }
  return cachedModule;
}

module.exports = {
  loadTokLeys
};
