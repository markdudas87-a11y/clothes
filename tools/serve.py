"""Serves the built app (dist/) on the LAN.

Like `python3 -m http.server`, but it tells the browser to check index.html on every
open (so a new version shows up right away on the phone) and to keep the hashed files
in assets/ forever (their name changes when their content does).

Usage: python3 tools/serve.py [port=5174] [directory=dist]
"""

import functools
import http.server
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        if getattr(self, "path", "").startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5174
    directory = sys.argv[2] if len(sys.argv) > 2 else "dist"
    handler = functools.partial(Handler, directory=directory)
    with http.server.ThreadingHTTPServer(("0.0.0.0", port), handler) as server:
        server.serve_forever()


if __name__ == "__main__":
    main()
