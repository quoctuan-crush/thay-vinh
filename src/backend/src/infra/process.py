"""Start the actual interpreter so PID checks and cancellation work in Windows venvs."""
import os
import subprocess
import sys


def start_python(args: list[str], *, env=None, **options) -> subprocess.Popen:
    child_env = dict(os.environ if env is None else env)
    executable = sys.executable
    # The Windows venv redirector otherwise keeps a separate PID until its child exits.
    if os.name == "nt" and sys.prefix != sys.base_prefix:
        executable = sys._base_executable
        child_env["__PYVENV_LAUNCHER__"] = sys.executable
    return subprocess.Popen(
        [executable, "-X", "utf8", "-B", *args],
        env=child_env,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        **options,
    )
