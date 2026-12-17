import gzip
import http.server
import json
import os
import socketserver
import subprocess
import sys
import time
from datetime import datetime, timezone

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8081
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
ALLOWED_BUILD_PKGS = {
    'player', 'audio', 'lightbox', 'uploader', 'pdfvisualizer', 'pdfcompiler', 'transcoder', 'all'
}


def snapshot_mtimes():
    mtimes = {}
    dash_path = os.path.join(ROOT_DIR, 'dashboard.html')
    if os.path.exists(dash_path):
        mtimes[dash_path] = os.path.getmtime(dash_path)
    packets_dir = os.path.join(ROOT_DIR, 'packets')
    if os.path.isdir(packets_dir):
        for pkg in os.listdir(packets_dir):
            pkg_json = os.path.join(packets_dir, pkg, 'package.json')
            if os.path.exists(pkg_json):
                try:
                    mtimes[pkg_json] = os.path.getmtime(pkg_json)
                except OSError:
                    pass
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


def get_gzip_size(filepath):
    try:
        with open(filepath, 'rb') as fh:
            raw = fh.read()
        return len(raw), len(gzip.compress(raw, compresslevel=6))
    except OSError:
        return 0, 0


def estimate_ms(gzip_bytes, mbps):
    if gzip_bytes <= 0 or mbps <= 0:
        return 0
    bits = gzip_bytes * 8
    bps = mbps * 1_000_000
    return round((bits / bps) * 1000, 1)


def get_git_info():
    def run_git(args):
        try:
            proc = subprocess.run(
                ['git'] + args,
                cwd=ROOT_DIR,
                capture_output=True,
                text=True,
                encoding='utf-8',
                errors='replace',
                timeout=5,
            )
            return proc.stdout.strip() if proc.returncode == 0 else ''
        except Exception:
            return ''

    branch = run_git(['rev-parse', '--abbrev-ref', 'HEAD'])
    last_commit = run_git(['log', '-1', '--pretty=format:%h|%s|%ci'])
    last_tag = run_git(['describe', '--tags', '--abbrev=0'])
    parts = last_commit.split('|', 2) if last_commit else []
    return {
        'branch': branch or 'unknown',
        'commitHash': parts[0] if len(parts) > 0 else '',
        'commitMessage': parts[1] if len(parts) > 1 else '',
        'commitDate': parts[2] if len(parts) > 2 else '',
        'lastTag': last_tag,
    }


def collect_metrics():
    packets_dir = os.path.join(ROOT_DIR, 'packets')
    packages = []

    if os.path.isdir(packets_dir):
        for pkg in sorted(os.listdir(packets_dir)):
            pkg_dir = os.path.join(packets_dir, pkg)
            if not os.path.isdir(pkg_dir):
                continue

            pkg_json_path = os.path.join(pkg_dir, 'package.json')
            meta = {'name': pkg, 'version': '0.0.0', 'description': ''}
            if os.path.isfile(pkg_json_path):
                try:
                    with open(pkg_json_path, 'r', encoding='utf-8') as fh:
                        parsed = json.load(fh)
                        meta['name'] = parsed.get('name', pkg)
                        meta['version'] = parsed.get('version', '0.0.0')
                        meta['description'] = parsed.get('description', '')
                except Exception:
                    pass

            dist_dir = os.path.join(pkg_dir, 'dist')
            files_info = []
            latest_mtime = 0
            js_raw = 0
            js_gz = 0
            css_raw = 0
            css_gz = 0
            min_raw = 0
            min_gz = 0

            if os.path.isdir(dist_dir):
                for root, _, files in os.walk(dist_dir):
                    for fname in sorted(files):
                        fpath = os.path.join(root, fname)
                        rel = os.path.relpath(fpath, dist_dir).replace('\\', '/')
                        try:
                            st = os.stat(fpath)
                        except OSError:
                            continue
                        if st.st_mtime > latest_mtime:
                            latest_mtime = st.st_mtime
                        raw_size, gz_size = get_gzip_size(fpath)

                        if fname.endswith('.map'):
                            kind = 'map'
                        elif fname.endswith('.d.ts'):
                            kind = 'types'
                        elif fname.endswith('.css'):
                            kind = 'css'
                            css_raw += raw_size
                            css_gz += gz_size
                        elif fname.endswith('.min.js'):
                            kind = 'min-js'
                            min_raw += raw_size
                            min_gz += gz_size
                        elif fname.endswith('.js') or fname.endswith('.mjs') or fname.endswith('.cjs'):
                            kind = 'js'
                            if fname.endswith('.js') and not fname.endswith('.cjs'):
                                js_raw += raw_size
                                js_gz += gz_size
                        else:
                            kind = 'asset'

                        files_info.append({
                            'file': rel,
                            'kind': kind,
                            'rawBytes': raw_size,
                            'gzipBytes': gz_size,
                            'mtime': datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
                            'url': f'/packets/{pkg}/dist/{rel}',
                        })

            primary_js_raw = min_raw if min_raw > 0 else js_raw
            primary_js_gz = min_gz if min_gz > 0 else js_gz
            total_runtime_raw = primary_js_raw + css_raw
            total_runtime_gz = primary_js_gz + css_gz

            packages.append({
                'id': pkg,
                'name': meta['name'],
                'version': meta['version'],
                'description': meta['description'],
                'hasDist': os.path.isdir(dist_dir) and len(files_info) > 0,
                'lastBuild': datetime.fromtimestamp(latest_mtime, tz=timezone.utc).isoformat() if latest_mtime else None,
                'primaryRawBytes': total_runtime_raw,
                'primaryGzipBytes': total_runtime_gz,
                'jsRawBytes': primary_js_raw,
                'jsGzipBytes': primary_js_gz,
                'cssRawBytes': css_raw,
                'cssGzipBytes': css_gz,
                'loadEstimatesMs': {
                    'fiber50': estimate_ms(total_runtime_gz, 50),
                    '4g10': estimate_ms(total_runtime_gz, 10),
                    '3gFast': estimate_ms(total_runtime_gz, 1.6),
                },
                'files': files_info,
            })

    demos = []
    demo_dist = os.path.join(ROOT_DIR, 'demo-site', 'dist')
    if os.path.isdir(demo_dist):
        for fname in sorted(os.listdir(demo_dist)):
            if fname.endswith('.html'):
                demos.append({
                    'label': f'demo-site / {fname}',
                    'url': f'/demo-site/dist/{fname}',
                    'group': 'demo-site',
                })
    if os.path.isdir(packets_dir):
        for pkg in sorted(os.listdir(packets_dir)):
            idx = os.path.join(packets_dir, pkg, 'index.html')
            if os.path.isfile(idx):
                demos.append({
                    'label': f'packets/{pkg} / index.html',
                    'url': f'/packets/{pkg}/index.html',
                    'group': 'packet',
                })

    return {
        'generatedAt': datetime.now(timezone.utc).isoformat(),
        'git': get_git_info(),
        'packages': packages,
        'demos': demos,
    }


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
        clean_path = self.path.split('?', 1)[0]
        if clean_path == '/api/metrics':
            self.send_json(200, collect_metrics())
            return

        if clean_path == '/api/events':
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
                        self.wfile.write(b'event: metrics\ndata: {"changed":true}\n\n')
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                return
        super().do_GET()

    def do_POST(self):
        if self.path == '/api/test':
            test_script = os.path.join(ROOT_DIR, 'test-npm-suite.js')
            npm_cmd = 'npm.cmd' if os.name == 'nt' else 'npm'
            cmd = ['node', 'test-npm-suite.js'] if os.path.isfile(test_script) else [npm_cmd, 'test']
            try:
                proc = subprocess.run(
                    cmd,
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
                    'metrics': collect_metrics(),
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
                print(f">> Live Metrics API: http://127.0.0.1:{port}/api/metrics")
                print("=" * 55 + "\n")
                sys.stdout.flush()
                httpd.serve_forever()
                break
        except OSError:
            continue


if __name__ == "__main__":
    run()
