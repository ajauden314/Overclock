"""Read-only PC stats for OVERCLOCK. Setup: pip install psutil
Run: python agent.py https://YOURNAME.github.io   (origin only, no path)"""
import json, subprocess, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer
import psutil

ORIGIN = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:8000'
last = None

def gpus():  # NVIDIA only
    try:
        q = 'name,utilization.gpu,memory.used,memory.total,temperature.gpu'
        out = subprocess.check_output(['nvidia-smi', f'--query-gpu={q}', '--format=csv,noheader,nounits'], text=True, timeout=2)
        return [dict(name=n, load=float(l), used=u, total=t, temp=c) for n, l, u, t, c in (x.split(', ') for x in out.strip().splitlines())]
    except Exception:
        return []

def procs(details):
    rows = []
    keys = ['pid', 'name', 'memory_info'] + (['status', 'username', 'num_threads'] if details else [])
    for p in psutil.process_iter(keys):
        try:
            i = p.info
            r = dict(name=i['name'] or '?', pid=i['pid'], cpu=round(p.cpu_percent() / psutil.cpu_count(), 1),
                     memory=round(i['memory_info'].rss / 1048576) if i['memory_info'] else 0)
            if details:
                r.update(status=i['status'], user=i['username'], threads=i['num_threads'])
            rows.append(r)
        except psutil.Error:
            pass
    return rows

def startup():  # Windows Run keys only
    rows = []
    try:
        import winreg
        for hive, scope in ((winreg.HKEY_CURRENT_USER, 'You'), (winreg.HKEY_LOCAL_MACHINE, 'All users')):
            with winreg.OpenKey(hive, r'Software\Microsoft\Windows\CurrentVersion\Run') as k:
                for n in range(winreg.QueryInfoKey(k)[1]):
                    rows.append(dict(name=winreg.EnumValue(k, n)[0], scope=scope))
    except (ImportError, OSError):
        pass
    return rows

def services():  # Windows only
    rows = []
    for s in getattr(psutil, 'win_service_iter', lambda: [])():
        try:
            rows.append(dict(name=s.name(), status=s.status(), description=s.display_name()))
        except (psutil.Error, OSError):
            pass
    return rows

def stats(tab):
    global last
    now, io, net = time.time(), psutil.disk_io_counters(), psutil.net_io_counters()
    cur = (now, io.read_bytes if io else 0, io.write_bytes if io else 0, net.bytes_sent, net.bytes_recv)
    old, last = last or cur, cur
    dt = max(now - old[0], 0.001)
    read, write, send, recv = (max(0, cur[i] - old[i]) / dt for i in range(1, 5))
    parts = {}
    for p in psutil.disk_partitions():
        try:
            parts[p.mountpoint] = f'{psutil.disk_usage(p.mountpoint).percent}% full'
        except OSError:
            pass
    cores, freq, mem = psutil.cpu_percent(percpu=True), psutil.cpu_freq(), psutil.virtual_memory()
    d = dict(cpu=sum(cores) / len(cores), cores=cores, physical=psutil.cpu_count(False), freq=round(freq.current) if freq else 0,
             count=len(psutil.pids()), uptime=now - psutil.boot_time(), swap=psutil.swap_memory().used,
             mem=dict(percent=mem.percent, used=mem.total - mem.available, available=mem.available, total=mem.total),
             disk=dict(read=read, write=write, rate=read + write, parts=parts),
             net=dict(send=send, recv=recv, rate=send + recv), gpus=gpus())
    if tab in ('Processes', 'Details'):
        d['procs'] = procs(tab == 'Details')
    elif tab == 'Users':
        d['users'] = [dict(name=u.name, terminal=u.terminal, since=time.ctime(u.started)) for u in psutil.users()]
    elif tab == 'Startup':
        d['startup'] = startup()
    elif tab == 'Services':
        d['services'] = services()
    return d

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Only your site may read, and only through the loopback address.
        if self.headers.get('Origin') != ORIGIN or self.headers.get('Host') != '127.0.0.1:8765':
            return self.send_error(403)
        body = json.dumps(stats(self.path.partition('tab=')[2])).encode()
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', ORIGIN)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

print('Serving stats to', ORIGIN, '- press Ctrl+C to stop')
HTTPServer(('127.0.0.1', 8765), Handler).serve_forever()
