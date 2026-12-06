#!/usr/bin/env python3
"""Serve the planner at http://localhost:8417 and save selections to save.json."""
import http.server
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
SAVE = os.path.join(ROOT, "save.json")
PORT = 8417


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_PUT(self):
        if self.path != "/save.json":
            self.send_error(404)
            return
        body = self.rfile.read(int(self.headers["Content-Length"]))
        with open(SAVE, "wb") as f:
            f.write(body)
        self.send_response(204)
        self.end_headers()

    def end_headers(self):
        if self.path.startswith("/save.json"):
            self.send_header("Cache-Control", "no-store")
        elif self.path.startswith("/map/tiles/"):
            self.send_header("Cache-Control", "max-age=31536000, immutable")
        super().end_headers()

    def log_message(self, *args):
        pass


print(f"Planner running at http://localhost:{PORT}  (Ctrl+C to stop)")
http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
