# Thistlewick

Four beginner hardware lessons on a simulated XIAO ESP32-S3. Programs run in real MicroPython, in the browser. No accounts, no server, no tracking.

Run locally: `npm ci && npm run vendor`, then `python3 -m http.server 8791 --bind 127.0.0.1 -d docs`, then open http://localhost:8791

Test the lesson checks: `npm test`. It also runs before every publish, and a failure stops the publish.
