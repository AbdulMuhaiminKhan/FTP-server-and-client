import logging
import os

from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler
from pyftpdlib.servers import FTPServer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
USERS_FILE = os.path.join(BASE_DIR, "users.ini")
LOG_FILE = os.path.join(BASE_DIR, "ftp_server.log")
# Port 21 needs admin rights on most systems, so the default is 2121.
HOST = os.environ.get("FTP_HOST", "127.0.0.1")
PORT = int(os.environ.get("FTP_PORT", "2121"))

active_connections = 0


class CustomHandler(FTPHandler):
    banner = "Welcome to our server"

    def on_connect(self):
        global active_connections
        active_connections += 1
        print(f"client connected from {self.remote_ip}:{self.remote_port}")
        print(f"Active users {active_connections}")

    def on_disconnect(self):
        global active_connections
        active_connections -= 1
        print(f"client disconnected from {self.remote_ip}:{self.remote_port}")
        print(f"Active users {active_connections}")

    def on_login(self, username):
        print(f"User {username} logged in")

    def on_logout(self, username):
        print(f"User {username} logged out")


def load_users(authorizer, filename):
    """Read one user per line: username password home_folder permissions."""
    folder = os.path.dirname(os.path.abspath(filename))
    with open(filename, "r", encoding="utf-8") as f:
        for number, line in enumerate(f, start=1):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            try:
                username, password, rest = line.split(maxsplit=2)
                homedir, perm = rest.rsplit(maxsplit=1)  # the folder name may contain spaces
            except ValueError:
                raise ValueError(f"{filename}, line {number}: expected 'username password folder permissions'")
            homedir = os.path.join(folder, homedir)  # an absolute path stays as it is
            os.makedirs(homedir, exist_ok=True)
            if username == "anonymous":
                authorizer.add_anonymous(homedir, perm=perm)
            else:
                authorizer.add_user(username, password, homedir, perm=perm)
            logging.info("user %s, folder %s, permissions %s", username, homedir, perm)


def make_server(host=HOST, port=PORT, users_file=USERS_FILE):
    authorizer = DummyAuthorizer()
    load_users(authorizer, users_file)
    handler = type("Handler", (CustomHandler,), {"authorizer": authorizer})
    server = FTPServer((host, port), handler)
    server.max_cons = 256
    server.max_cons_per_ip = 5
    return server


def main():
    logging.basicConfig(filename=LOG_FILE, level=logging.INFO,
                        format="%(asctime)s - %(levelname)s - %(message)s")
    server = make_server()
    print(f"FTP server started on {HOST}:{PORT}. Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        print("Server is shutting down.")
        server.close_all()


if __name__ == "__main__":
    main()
