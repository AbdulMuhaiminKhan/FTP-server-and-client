<p align="center">
  <img src="docs/banner.svg" alt="FTP Server & Client: multi-user FTP server (pyftpdlib) and interactive CLI client (ftplib)" width="100%">
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.x-3776AB?style=flat-square&logo=python&logoColor=white">
  <img alt="pyftpdlib" src="https://img.shields.io/badge/server-pyftpdlib-36bcf7?style=flat-square">
  <img alt="ftplib" src="https://img.shields.io/badge/client-ftplib-1f6f8b?style=flat-square">
  <img alt="Protocol" src="https://img.shields.io/badge/protocol-FTP%20(RFC%20959)-555?style=flat-square">
</p>

<p align="center">
  A working FTP setup in two Python files: a multi-user server with per-user folders and permissions,<br>
  plus an interactive command-line client for browsing, uploading and downloading files.
</p>

<p align="center">
  <b><a href="https://abdulmuhaiminkhan.github.io/FTP-server-and-client/">Try a session in your browser</a></b> and read every command that crosses the wire.
</p>

## ✨ Features

**Server** (`putftpdlib_server.py`)
- Multi-user login loaded from a simple `users.ini` file
- **Per-user home folders** and permission strings, so users only see and change what they're allowed to
- **Anonymous read-only access** to a shared `public/` folder
- Connection lifecycle hooks: connect, disconnect, login and logout, with a live count of active users
- Connection limits: 256 total, 5 per IP
- Logging of every server event to `ftp_server.log`

**Client** (`client.py`)
- Interactive `ftp>` shell with defaults for host, port and user
- Remote and local navigation, plus upload and download

## 🖥️ Client commands

| Command | What it does |
|---|---|
| `ls` | List files in the current remote folder |
| `pwd` | Show the current remote folder |
| `cd <dir>` | Change the remote folder |
| `lcd <dir>` | Change the local folder |
| `get <file>` | Download a file |
| `put <file>` | Upload a file |
| `help` | Show all commands |
| `quit` / `exit` | Close the connection |

## 🚀 Run it

```bash
git clone https://github.com/AbdulMuhaiminKhan/FTP-server-and-client.git
cd FTP-server-and-client
pip install -r requirements.txt
```

**1. Start the server.** It listens on `127.0.0.1:2121`, so it needs no admin rights and is not visible to other computers:

```bash
python FTP_server_FTP_client/putftpdlib_server.py
```

**2. Connect with the client** in a second terminal. Press Enter to accept the defaults and log in as `anonymous`, or use `abdul` with password `12345`:

```bash
python FTP_server_FTP_client/client.py
```

**Users** live in `users.ini`, one per line. Folders are relative to that file and are created if missing:

```
<username> <password> <home_folder> <permissions>
anonymous - public elr
```

Permissions follow pyftpdlib: `e` change dir, `l` list, `r` download, `a` append, `d` delete, `f` rename, `m` make dir, `w` upload, `M` change file mode, `T` change file time.

**Address and port** come from `FTP_HOST` and `FTP_PORT`. To let other computers on your network connect, set `FTP_HOST=0.0.0.0`.

## ✅ Tests

```bash
pip install pytest
pytest
```

Six tests start a real server and connect to it: users stay in their own folder, wrong passwords are refused, anonymous can read but not write, and a failed download leaves no file behind.

## 🔐 Notes

- The credentials in `users.ini` are demo values for local testing only.
- Plain FTP sends passwords unencrypted. For anything beyond a local network, use FTPS (`pyftpdlib.handlers.TLS_FTPHandler`) or SFTP.

## 📁 Project structure

```
FTP_server_FTP_client/
├── putftpdlib_server.py   # FTP server with custom event handlers
├── client.py              # interactive FTP client
├── users.ini              # users, home folders and permissions
├── public/                # anonymous read-only share
└── abdul/, bill/          # sample per-user folders
```

---

<p align="center">
  Team project for a university networking course · <a href="https://github.com/AbdulMuhaiminKhan">Abdul Muhaimin Khan</a>
</p>
