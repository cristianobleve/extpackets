import http.server
import json
import os
import socketserver
import subprocess
import sys
import time

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8081
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
ALLOWED_BUILD_PKGS = {'player', 'audio', 'lightbox', 'uploader', 'pdfvisualizer', 'pdfcompiler', 'transcoder', 'all'}


def snapshot_mtimes():
    mtimes = {}
    dash_path = os.path.join(ROOT_DIR, 'dashboard.html')
    if os.path.exists(dash_path):
        mtimes[dash_path] = os.path.getmtime(dash_path)
    packets_dir = os.path.join(ROOT_DIR, 'packets')
    if os.path.isdir(packets_dir):
        for pkg in os.listdir(packets_dir):
            dist_dir = os.path.join(packets_dir, pkg, 'dist')
            if os.path.isdir(dist_dir):
                for root, _, files in os.walk(dist_dir):
                    for f in files:
                        fp = os.path.join(root, f)
                        try:
                            mtimes[fp] = os.path.getmtime(fp)
                        except OSError:
                            pass
    return mtimes


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, status, payload):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/api/events':
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
            self.send_header('Connection', 'keep-alive')
            self.end_headers()
            prev = snapshot_mtimes()
            try:
                self.wfile.write(b'event: connected\ndata: {"ok":true}\n\n')
                self.wfile.flush()
                while True:
                    time.sleep(1.0)
                    curr = snapshot_mtimes()
                    if curr != prev:
                        prev = curr
                        self.wfile.write(b'event: reload\ndata: {"changed":true}\n\n')
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                return
        super().do_GET()

    def do_POST(self):
        if self.path == '/api/test':
            try:
                proc = subprocess.run(
                    ['node', 'test-npm-suite.js'],
                    cwd=ROOT_DIR,
                    capture_output=True,
                    text=True,
                    encoding='utf-8',
                    errors='replace',
                    timeout=120,
                )
                self.send_json(200, {
                    'ok': proc.returncode == 0,
                    'exitCode': proc.returncode,
                    'output': (proc.stdout or '') + (proc.stderr or ''),
                })
            except Exception as exc:
                self.send_json(500, {'ok': False, 'exitCode': -1, 'output': str(exc)})
            return

        if self.path.startswith('/api/build/'):
            pkg = self.path[len('/api/build/'):].strip('/')
            if pkg not in ALLOWED_BUILD_PKGS:
                self.send_json(400, {'ok': False, 'exitCode': -1, 'output': f'Pacchetto non valido: {pkg}'})
                return
            script = 'build' if pkg == 'all' else f'build:{pkg}'
            npm_cmd = 'npm.cmd' if os.name == 'nt' else 'npm'
            try:
                proc = subprocess.run(
                    [npm_cmd, 'run', script],
                    cwd=ROOT_DIR,
                    capture_output=True,
                    text=True,
                    encoding='utf-8',
                    errors='replace',
                    timeout=180,
                )
                self.send_json(200, {
                    'ok': proc.returncode == 0,
                    'exitCode': proc.returncode,
                    'output': (proc.stdout or '') + (proc.stderr or ''),
                })
            except Exception as exc:
                self.send_json(500, {'ok': False, 'exitCode': -1, 'output': str(exc)})
            return

        self.send_json(404, {'ok': False, 'error': 'Endpoint non trovato'})


def run():
    for port in [PORT, 8081, 8082, 8000, 5000]:
        try:
            with ThreadingHTTPServer(("127.0.0.1", port), Handler) as httpd:
                dash_url = f"http://127.0.0.1:{port}/dashboard.html"
                print("\n" + "=" * 55)
                print(f">> ExtPackets Live Server running at: http://127.0.0.1:{port}")
                print(f">> Dashboard: {dash_url}")
                print("=" * 55 + "\n")
                sys.stdout.flush()
                httpd.serve_forever()
                break
        except OSError:
            continue


if __name__ == "__main__":
    run()
