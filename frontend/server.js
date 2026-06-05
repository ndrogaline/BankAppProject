const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.PORT || 5173);
const root = __dirname;

const types = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript"
};

const server = http.createServer((request, response) => {
  const requestPath = new URL(request.url, `http://localhost:${port}`).pathname;
  const urlPath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = path.resolve(root, `.${path.normalize(urlPath)}`);

  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403, { "Content-Type": "text/plain" });
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404, { "Content-Type": "text/plain" });
      response.end("Not found");
      return;
    }

    response.writeHead(200, { "Content-Type": types[path.extname(filePath)] || "application/octet-stream" });
    response.end(content);
  });
});

server.listen(port, () => {
  console.log(`Frontend running at http://localhost:${port}`);
});
