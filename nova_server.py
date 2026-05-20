"""
╔══════════════════════════════════════════════════════════╗
║         NOVA AI — Local File Server                      ║
║  Runs on http://localhost:9999                           ║
║  Lets Nova AI control files on YOUR PC via voice         ║
║  Works on Windows, Mac, Linux                            ║
╚══════════════════════════════════════════════════════════╝

HOW TO RUN:
  Windows : Double-click START_NOVA.bat
  Mac/Linux: python3 nova_server.py

VOICE COMMANDS (speak in Nova AI):
  "Create file hello.txt"
  "Create folder MyProject"
  "Delete file hello.txt"
  "Rename file old.txt to new.txt"
  "List files"
"""

import http.server
import json
import os
import shutil
import platform
import subprocess
import sys
import ctypes
import traceback
import time

try:
    import psutil
    import pyautogui
    from PIL import ImageGrab
    HAS_EXT_LIBS = True
except ImportError:
    HAS_EXT_LIBS = False

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# ── Where files are saved (Desktop) ──────────────────────
def get_desktop():
    home = os.path.expanduser("~")
    desktop = os.path.join(home, "Desktop")
    if os.path.isdir(desktop):
        return desktop
    # Fallback: home directory
    return home

WORK_DIR = get_desktop()

# ──────────────────────────────────────────────────────────
class NovaHandler(http.server.BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        # Simple console log
        print(f"[Nova] {args[0]} → {args[1]}")

    def send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_cors()
        self.end_headers()

    def do_POST(self):
        if self.path != "/file":
            self.send_response(404)
            self.end_headers()
            return

        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length)

        try:
            data = json.loads(body)
        except Exception:
            self._reply({"success": False, "error": "Invalid JSON"})
            return

        action = data.get("action", "")

        try:
            if action == "create":
                result = self._create(data)
            elif action == "delete":
                result = self._delete(data)
            elif action == "rename":
                result = self._rename(data)
            elif action == "list":
                result = self._list()
            elif action == "open":
                result = self._open(data)
            elif action == "search":
                result = self._search_pc(data)
            elif action == "open_path":
                result = self._open_path(data)
            elif action == "shutdown":
                result = self._shutdown(data)
            elif action == "system_control":
                result = self._system_control(data)
            elif action == "close_app":
                result = self._close_app(data)
            elif action == "media":
                result = self._media(data)
            elif action == "status":
                result = self._status()
            elif action == "utility":
                result = self._utility(data)
            elif action == "processes":
                result = self._processes()
            elif action == "network":
                result = self._network_status()
            elif action == "brightness":
                result = self._brightness(data)
            elif action == "sys_info":
                result = self._sys_info()
            elif action == "save_note":
                result = self._save_note(data)
            elif action == "world_news":
                result = self._world_news()
            else:
                result = {"success": False, "error": f"Unknown action: {action}"}
        except Exception as e:
            result = {"success": False, "error": str(e)}

        self._reply(result)

    def _reply(self, obj):
        body = json.dumps(obj).encode()
        self.send_response(200)
        self.send_cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    # ── SHUTDOWN / CANCEL SHUTDOWN ────────────────────────
    def _shutdown(self, data):
        abort = data.get("abort", False)
        if platform.system() != "Windows":
            return {"success": False, "error": "Shutdown only supported on Windows"}
        try:
            if abort:
                # Cancel a pending shutdown
                subprocess.Popen("shutdown /a", shell=True)
                print("[Nova] ✅ Shutdown aborted")
                return {"success": True, "message": "Shutdown cancelled"}
            else:
                delay = int(data.get("delay", 30))
                delay = max(5, min(delay, 3600))  # clamp 5s – 1hr
                subprocess.Popen(f"shutdown /s /t {delay}", shell=True)
                print(f"[Nova] ⚡ Shutdown scheduled in {delay}s")
                return {"success": True, "message": f"Shutdown in {delay} seconds"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── CREATE file or folder ──────────────────────────────
    def _create(self, data):
        name = data.get("name", "").strip()
        is_folder = data.get("is_folder", False)
        if not name:
            return {"success": False, "error": "No name provided"}

        # Safety: no path traversal
        if ".." in name or "/" in name or "\\" in name:
            return {"success": False, "error": "Invalid name"}

        path = os.path.join(WORK_DIR, name)

        if is_folder:
            os.makedirs(path, exist_ok=True)
            print(f"[Nova] ✅ Created folder: {path}")
        else:
            # Create empty file (or touch existing)
            with open(path, "a", encoding="utf-8") as f:
                pass
            print(f"[Nova] ✅ Created file: {path}")

        return {"success": True, "path": path}

    # ── DELETE file or folder ──────────────────────────────
    def _delete(self, data):
        name = data.get("name", "").strip()
        if not name:
            return {"success": False, "error": "No name provided"}
        if ".." in name or "/" in name or "\\" in name:
            return {"success": False, "error": "Invalid name"}

        path = os.path.join(WORK_DIR, name)

        if not os.path.exists(path):
            return {"success": False, "error": f'"{name}" not found on Desktop'}

        if os.path.isdir(path):
            shutil.rmtree(path)
        else:
            os.remove(path)

        print(f"[Nova] 🗑️  Deleted: {path}")
        return {"success": True}

    # ── RENAME file or folder ──────────────────────────────
    def _rename(self, data):
        old = data.get("name", "").strip()
        new = data.get("new_name", "").strip()
        if not old or not new:
            return {"success": False, "error": "Need both old and new name"}
        for n in (old, new):
            if ".." in n or "/" in n or "\\" in n:
                return {"success": False, "error": "Invalid name"}

        old_path = os.path.join(WORK_DIR, old)
        new_path = os.path.join(WORK_DIR, new)

        if not os.path.exists(old_path):
            return {"success": False, "error": f'"{old}" not found on Desktop'}
        if os.path.exists(new_path):
            return {"success": False, "error": f'"{new}" already exists'}

        os.rename(old_path, new_path)
        print(f"[Nova] ✏️  Renamed: {old} → {new}")
        return {"success": True}

    # ── LIST files on Desktop ─────────────────────────────
    def _list(self):
        try:
            items = os.listdir(WORK_DIR)
            items.sort()
            print(f"[Nova] 📋 Listed {len(items)} items")
            return {"success": True, "files": items}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── OPEN file or folder ──────────────────────────────
    def _open(self, data):
        name = data.get("name", "").strip()
        if not name:
            return {"success": False, "error": "No name provided"}

        if ".." in name or "/" in name or "\\" in name:
            return {"success": False, "error": "Invalid name"}

        path = os.path.join(WORK_DIR, name)

        if not os.path.exists(path):
            # Check for native system apps (Windows only)
            if platform.system() == 'Windows':
                system_apps = {
                    "powerpoint": "powerpnt",
                    "ppt": "powerpnt",
                    "word": "winword",
                    "ms word": "winword",
                    "excel": "excel",
                    "outlook": "outlook",
                    "onenote": "onenote",
                    "access": "msaccess",
                    "publisher": "mspub",
                    "notepad": "notepad",
                    "wordpad": "write",
                    "calculator": "calc",
                    "calc": "calc",
                    "chrome": "chrome",
                    "google chrome": "chrome",
                    "edge": "msedge",
                    "microsoft edge": "msedge",
                    "firefox": "firefox",
                    "brave": "brave",
                    "opera": "opera",
                    "cmd": "cmd",
                    "command prompt": "cmd",
                    "powershell": "powershell",
                    "paint": "mspaint",
                    "task manager": "taskmgr",
                    "control panel": "control",
                    "settings": "ms-settings:",
                    "registry editor": "regedit",
                    "device manager": "devmgmt.msc",
                    "file explorer": "explorer",
                    "explorer": "explorer",
                    "snipping tool": "snippingtool",
                    "vlc": "vlc",
                    "vlc player": "vlc",
                    "spotify": "spotify",
                    "vscode": "code",
                    "visual studio code": "code",
                    "teams": "msteams:",
                    "zoom": "zoom",
                    "slack": "slack",
                    "skype": "skype:",
                    "whatsapp": "whatsapp:",
                    "telegram": "telegram",
                    "services": "services.msc",
                    "system information": "msinfo32",
                    "disk cleanup": "cleanmgr",
                    "event viewer": "eventvwr",
                    "computer management": "compmgmt.msc",
                    "resource monitor": "resmon",
                    "character map": "charmap",
                    "on screen keyboard": "osk",
                    "magnifier": "magnify",
                    "narrator": "narrator",
                    "remote desktop": "mstsc",
                    "task scheduler": "taskschd.msc",
                    "performance monitor": "perfmon",
                    "system configuration": "msconfig",
                    "windows security": "windowsdefender:"
                }
                if name.lower() in system_apps:
                    try:
                        # Use start to launch apps, shell=True is needed for start command
                        subprocess.Popen(f'start "" "{system_apps[name.lower()]}"', shell=True)
                        print(f"[Nova] 🚀 Opened App: {name}")
                        return {"success": True}
                    except Exception:
                        pass # Fall through to fuzzy match if it fails

            # Step 1: Fuzzy match on Desktop
            target = name.lower().replace(" ", "")
            found = False
            try:
                for item in os.listdir(WORK_DIR):
                    if item.lower().replace(" ", "") == target:
                        path = os.path.join(WORK_DIR, item)
                        found = True
                        break
            except Exception:
                pass

            # Step 2: Search entire PC if still not found
            if not found:
                result = self._search_pc({"name": name})
                if result["success"] and result.get("results"):
                    path = result["results"][0]["path"]
                    found = True
                    print(f"[Nova] 🔍 Found on PC: {path}")

            if not found:
                return {"success": False, "error": f'"{name}" not found on Desktop or PC'}

        try:
            if platform.system() == 'Windows':
                subprocess.Popen(f'start "" "{path}"', shell=True)
            elif platform.system() == 'Darwin':
                subprocess.call(['open', path])
            else:
                subprocess.call(['xdg-open', path])
            print(f"[Nova] 📂 Opened: {path}")
            return {"success": True, "path": path}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── OPEN by absolute path (from search results) ──────
    def _open_path(self, data):
        path = data.get("path", "").strip()
        if not path:
            return {"success": False, "error": "No path provided"}
        if not os.path.exists(path):
            return {"success": False, "error": f"Path not found: {path}"}
        try:
            if platform.system() == 'Windows':
                subprocess.Popen(f'start "" "{path}"', shell=True)
            elif platform.system() == 'Darwin':
                subprocess.call(['open', path])
            else:
                subprocess.call(['xdg-open', path])
            print(f"[Nova] 📂 Opened path: {path}")
            return {"success": True}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── SEARCH entire PC for a file/folder ─────────────
    def _search_pc(self, data):
        name = data.get("name", "").strip()
        if not name:
            return {"success": False, "error": "No search name provided"}

        home = os.path.expanduser("~")
        # Common search locations (fast, no system folders)
        search_roots = [
            WORK_DIR,                                   # Desktop
            os.path.join(home, "Documents"),
            os.path.join(home, "Downloads"),
            os.path.join(home, "Pictures"),
            os.path.join(home, "Videos"),
            os.path.join(home, "Music"),
            os.path.join(home, "OneDrive"),
            os.path.join(home, "OneDrive", "Documents"),
            os.path.join(home, "OneDrive", "Desktop"),
            "C:\\Users",
        ]
        # Add all drive roots on Windows
        if platform.system() == 'Windows':
            import string
            for drive in string.ascii_uppercase:
                root = f"{drive}:\\"
                if os.path.exists(root) and root not in search_roots:
                    search_roots.append(root)

        target = name.lower().replace(" ", "")
        results = []
        seen_paths = set()
        MAX_RESULTS = 10
        MAX_DEPTH = 5  # Don't go too deep

        def _walk(folder, depth):
            if depth > MAX_DEPTH or len(results) >= MAX_RESULTS:
                return
            try:
                with os.scandir(folder) as it:
                    for entry in it:
                        if len(results) >= MAX_RESULTS:
                            return
                        # Skip hidden / system directories
                        if entry.name.startswith('.') or entry.name.lower() in (
                            'windows', 'system32', 'syswow64', '$recycle.bin',
                            'program files', 'program files (x86)', 'programdata',
                            'appdata', '__pycache__', 'node_modules', '.git'
                        ):
                            continue
                        fname = entry.name.lower().replace(" ", "")
                        # Match exact names or meaningful partial matches only.
                        # This avoids opening unrelated short folders like "en" or "File"
                        # when a longer requested filename is missing.
                        if target == fname or (len(target) >= 3 and target in fname):
                            normalized_path = os.path.normcase(os.path.abspath(entry.path))
                            if normalized_path not in seen_paths:
                                seen_paths.add(normalized_path)
                                results.append({
                                    "name": entry.name,
                                    "path": entry.path,
                                    "is_dir": entry.is_dir()
                                })
                        if entry.is_dir():
                            _walk(entry.path, depth + 1)
            except (PermissionError, OSError):
                pass

        for root in search_roots:
            if os.path.isdir(root):
                _walk(root, 0)
            if len(results) >= MAX_RESULTS:
                break

        print(f"[Nova] 🔍 Search '{name}': found {len(results)} results")
        return {"success": True, "results": results}


    # ── SYSTEM CONTROLS ────────────────────────────────
    def _system_control(self, data):
        cmd = data.get("command", "")
        if platform.system() != "Windows":
            return {"success": False, "error": "Only supported on Windows"}
        try:
            if cmd == "lock":
                ctypes.windll.user32.LockWorkStation()
                return {"success": True, "message": "PC Locked"}
            elif cmd == "sleep":
                # Ensure hibernation is off or sleep is allowed
                subprocess.Popen("rundll32.exe powrprof.dll,SetSuspendState 0,1,0", shell=True)
                return {"success": True, "message": "Going to sleep"}
            elif cmd == "restart":
                subprocess.Popen("shutdown /r /t 0", shell=True)
                return {"success": True, "message": "Restarting PC"}
            return {"success": False, "error": "Unknown command"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── CLOSE APP ─────────────────────────────────────
    def _close_app(self, data):
        app = data.get("app", "")
        pid = data.get("pid", "")
        if platform.system() != "Windows":
            return {"success": False, "error": "Only supported on Windows"}
        try:
            if pid:
                subprocess.Popen(f'taskkill /PID {pid} /F', shell=True)
                return {"success": True, "message": f"Closed PID {pid}"}
            
            # First try exactly the app name with .exe
            name = app.lower().replace(" ", "")
            if name in ["chrome", "googlechrome"]: name = "chrome"
            elif name in ["edge", "microsoftedge"]: name = "msedge"
            elif name in ["word"]: name = "winword"
            elif name in ["powerpoint"]: name = "powerpnt"
            elif name in ["excel"]: name = "excel"
            elif name in ["notepad"]: name = "notepad"
            elif name in ["explorer", "fileexplorer"]: name = "explorer"
            elif name in ["vscode"]: name = "code"

            if not name.endswith(".exe"):
                name += ".exe"
            subprocess.Popen(f'taskkill /IM {name} /F', shell=True)
            return {"success": True, "message": f"Closed {app}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── SYSTEM STATUS ─────────────────────────────────
    def _status(self):
        try:
            # 1. Disk usage fallback (uses standard library shutil)
            try:
                total, used, free = shutil.disk_usage('C:\\' if platform.system() == 'Windows' else '/')
                disk = int((used / total) * 100)
            except Exception:
                disk = 0

            # 2. CPU, RAM, and Battery
            if HAS_EXT_LIBS:
                # Use short interval so we do not block the single-threaded server thread
                cpu = psutil.cpu_percent(interval=None)
                if cpu == 0.0:
                    cpu = psutil.cpu_percent(interval=0.05)
                ram = psutil.virtual_memory().percent
                bat = getattr(psutil, "sensors_battery", lambda: None)()
                battery_str = f"{bat.percent}%" if bat else "Unknown"
                simulated = False
            else:
                import random
                cpu = random.randint(4, 18)
                ram = 38
                battery_str = "90%"
                simulated = True

            return {
                "success": True, 
                "cpu": cpu, 
                "ram": ram, 
                "disk": disk, 
                "battery": battery_str,
                "simulated": simulated
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── PROCESS LIST ──────────────────────────────────
    def _processes(self):
        # Fallback to tasklist on Windows if psutil is missing
        if platform.system() == "Windows":
            try:
                output = subprocess.check_output("tasklist /NH /FO CSV", shell=True).decode('utf-8', errors='ignore')
                lines = output.strip().split('\n')
                processes = []
                seen = set()
                for line in lines:
                    if not line.strip():
                        continue
                    parts = [p.strip('"') for p in line.split(',')]
                    if len(parts) >= 5:
                        name = parts[0]
                        pid = parts[1]
                        mem_str = parts[4].replace(' K', '').replace(',', '').strip()
                        try:
                            mem = int(mem_str) * 1024  # bytes
                        except ValueError:
                            mem = 0
                        # Filter key system tasks to keep list extremely clean
                        if name.lower() in ["system idle process", "system", "registry", "smss.exe", "csrss.exe"]:
                            continue
                        if name not in seen:
                            processes.append({"name": name, "pid": pid, "memory": mem})
                            seen.add(name)
                # Sort by memory descending
                processes.sort(key=lambda x: x["memory"], reverse=True)
                top_processes = processes[:5]
                # Format memory
                for p in top_processes:
                    p["memory"] = f"{p['memory'] / (1024*1024):.1f} MB"
                return {"success": True, "processes": top_processes, "method": "tasklist"}
            except Exception as e:
                pass

        if not HAS_EXT_LIBS:
            return {"success": False, "error": "psutil library not found"}

        try:
            processes = []
            for proc in psutil.process_iter(['pid', 'name', 'memory_info']):
                try:
                    info = proc.info
                    name = info['name']
                    pid = info['pid']
                    if name.lower() in ["system idle process", "system", "registry"]:
                        continue
                    mem = info['memory_info'].rss if info['memory_info'] else 0
                    processes.append({"name": name, "pid": pid, "memory": mem})
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            
            processes.sort(key=lambda x: x['memory'], reverse=True)
            top_5 = processes[:5]
            for p in top_5:
                p["memory"] = f"{p['memory'] / (1024*1024):.1f} MB"
            return {"success": True, "processes": top_5, "method": "psutil"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── NETWORK STATUS ────────────────────────────────
    def _network_status(self):
        try:
            import socket
            hostname = socket.gethostname()
            local_ip = socket.gethostbyname(hostname)
            
            # Simple latency ping to a stable target (Google DNS)
            param = '-n' if platform.system() == 'Windows' else '-c'
            command = ['ping', param, '1', '8.8.8.8']
            ping_start = time.time()
            ping_ok = subprocess.call(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) == 0
            ping_ms = int((time.time() - ping_start) * 1000) if ping_ok else "Timeout"
            
            return {
                "success": True,
                "local_ip": local_ip,
                "ping": f"{ping_ms} ms" if ping_ok else "Offline",
                "connected": ping_ok
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── BRIGHTNESS CONTROL ──────────────────────────────
    def _brightness(self, data):
        level = data.get("level", 50)
        if platform.system() != "Windows":
            return {"success": False, "error": "Brightness control only supported on Windows"}
        try:
            level = max(0, min(100, int(level)))
            # Requires WMI via PowerShell
            cmd = f"(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1,{level})"
            subprocess.Popen(["powershell", "-Command", cmd], creationflags=subprocess.CREATE_NO_WINDOW)
            print(f"[Nova] ☀️ Brightness set to {level}%")
            return {"success": True, "level": level}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── SYSTEM INFO (HARDWARE) ─────────────────────────
    def _sys_info(self):
        if platform.system() != "Windows":
            return {"success": False, "error": "System info only supported on Windows"}
        try:
            wmi = __import__("wmi")
            w = wmi.WMI()
            os_info = w.Win32_OperatingSystem()[0].Caption
            cpu_info = w.Win32_Processor()[0].Name
            gpu_info = w.Win32_VideoController()[0].Name
            return {
                "success": True,
                "os": os_info,
                "cpu": cpu_info,
                "gpu": gpu_info
            }
        except Exception:
            # Modern Windows fallback if the optional wmi python library is not installed
            try:
                ps_script = (
                    "$info = [ordered]@{"
                    "'os'=(Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue).Caption;"
                    "'cpu'=(Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Name);"
                    "'gpu'=(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Name)"
                    "}; $info | ConvertTo-Json -Compress"
                )
                output = subprocess.check_output(
                    ["powershell.exe", "-NoProfile", "-Command", ps_script],
                    stderr=subprocess.DEVNULL
                ).decode("utf-8", errors="ignore").strip()
                json_lines = [
                    line.strip() for line in output.splitlines()
                    if line.strip().startswith("{") and line.strip().endswith("}")
                ]
                if json_lines:
                    output = json_lines[-1]
                info = json.loads(output)
                os_info = info.get("os") if isinstance(info.get("os"), str) else None
                cpu_info = info.get("cpu") if isinstance(info.get("cpu"), str) else None
                gpu_info = info.get("gpu") if isinstance(info.get("gpu"), str) else None
                return {
                    "success": True,
                    "os": os_info or platform.platform(),
                    "cpu": cpu_info or platform.processor() or "Unknown CPU",
                    "gpu": gpu_info or "Unknown GPU"
                }
            except Exception as ps_error:
                # Legacy fallback for older Windows systems
                try:
                    os_info = subprocess.check_output('wmic os get Caption', shell=True, stderr=subprocess.DEVNULL).decode().split('\\n')[1].strip()
                    cpu_info = subprocess.check_output('wmic cpu get Name', shell=True, stderr=subprocess.DEVNULL).decode().split('\\n')[1].strip()
                    gpu_info = subprocess.check_output('wmic path win32_VideoController get name', shell=True, stderr=subprocess.DEVNULL).decode().split('\\n')[1].strip()
                    return {
                        "success": True,
                        "os": os_info,
                        "cpu": cpu_info,
                        "gpu": gpu_info
                    }
                except Exception as wmic_error:
                    return {"success": False, "error": f"powershell failed: {ps_error}; wmic failed: {wmic_error}"}

    # ── MEDIA CONTROLS ────────────────────────────────
    def _media(self, data):
        if not HAS_EXT_LIBS:
            return {"success": False, "error": "Please install pyautogui: pip install pyautogui"}
        cmd = data.get("command", "")
        try:
            if cmd == "playpause":
                pyautogui.press("playpause")
            elif cmd == "next":
                pyautogui.press("nexttrack")
            elif cmd == "prev":
                pyautogui.press("prevtrack")
            elif cmd == "volup":
                pyautogui.press("volumeup", presses=5)
            elif cmd == "voldown":
                pyautogui.press("volumedown", presses=5)
            elif cmd == "mute":
                pyautogui.press("volumemute")
            else:
                return {"success": False, "error": "Unknown media command"}
            return {"success": True, "message": f"Media command: {cmd}"}
        except Exception as e:
            return {"success": False, "error": str(e)}


    # ── DESKTOP UTILITIES ─────────────────────────────
    def _utility(self, data):
        cmd = data.get("command", "")
        try:
            if cmd == "empty_trash":
                if platform.system() == "Windows":
                    # 7 = SHERB_NOCONFIRMATION | SHERB_NOPROGRESSUI | SHERB_NOSOUND
                    ctypes.windll.shell32.SHEmptyRecycleBinW(None, None, 7)
                    return {"success": True, "message": "Trash emptied"}
                return {"success": False, "error": "Only supported on Windows"}
            elif cmd == "screenshot":
                if not HAS_EXT_LIBS:
                    return {"success": False, "error": "Please install pillow: pip install pillow"}
                ts = int(time.time())
                path = os.path.join(WORK_DIR, f"screenshot_{ts}.png")
                ImageGrab.grab().save(path)
                return {"success": True, "message": "Screenshot saved to Desktop"}
            elif cmd == "clipboard":
                if platform.system() == "Windows":
                    txt = subprocess.check_output(['powershell', '-command', 'Get-Clipboard']).decode('utf-8').strip()
                    return {"success": True, "text": txt}
                return {"success": False, "error": "Only supported on Windows"}
            return {"success": False, "error": "Unknown utility command"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── VOICE NOTES ──────────────────────────────────
    def _save_note(self, data):
        text = data.get("text", "")
        if not text:
            return {"success": False, "error": "No text provided for the note"}
        try:
            timestamp = time.strftime("%Y%m%d_%H%M%S")
            filename = f"Nova_Note_{timestamp}.txt"
            filepath = os.path.join(WORK_DIR, filename)
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(text)
            print(f"[Nova] 📝 Saved Note: {filename}")
            return {"success": True, "file": filename}
        except Exception as e:
            return {"success": False, "error": str(e)}

    # ── WORLD NEWS ───────────────────────────────────
    def _world_news(self):
        import urllib.request
        import xml.etree.ElementTree as ET
        url = "https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en"
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=5) as response:
                xml_data = response.read()
            root = ET.fromstring(xml_data)
            items = []
            for item in root.findall('.//item')[:10]:
                title = item.find('title').text if item.find('title') is not None else ""
                link = item.find('link').text if item.find('link') is not None else ""
                pubDate = item.find('pubDate').text if item.find('pubDate') is not None else ""
                source = item.find('source').text if item.find('source') is not None else ""
                
                clean_title = title
                if " - " in title:
                    clean_title = title.rsplit(" - ", 1)[0]
                    
                items.append({
                    "title": clean_title,
                    "link": link,
                    "pubDate": pubDate,
                    "source": source
                })
            return {"success": True, "news": items}
        except Exception as e:
            return {"success": False, "error": str(e)}

# ─────────────────────────────────────────────────────────
if __name__ == "__main__":
    PORT = 9999
    system = platform.system()

    print("╔══════════════════════════════════════════╗")
    print("║       NOVA AI — File Server              ║")
    print(f"║  System : {system:<31}║")
    print(f"║  Folder : {WORK_DIR[:31]:<31}║")
    print(f"║  URL    : http://localhost:{PORT}           ║")
    print("║                                          ║")
    print("║  Open index.html in Chrome/Edge          ║")
    print("║  Press Ctrl+C to stop                    ║")
    print("╚══════════════════════════════════════════╝")
    print()

    server = http.server.HTTPServer(("localhost", PORT), NovaHandler)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[Nova] Server stopped.")
        server.server_close()
