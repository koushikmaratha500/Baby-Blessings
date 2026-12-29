// Local stand-in for the Google web app: npm run mock. Data is lost when it stops.
import { createServer } from "node:http";
import { loadScript } from "./fake-google.mjs";

const script = loadScript(process.env.APPS_SCRIPT_SECRET || "local-secret");
createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  res.setHeader("Content-Type", "application/json");
  res.end(script.post(body));
}).listen(4010, "127.0.0.1", () => console.log("Mock Apps Script on http://127.0.0.1:4010"));
