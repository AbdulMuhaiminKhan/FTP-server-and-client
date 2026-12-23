"""End-to-end tests: a real server on a free port, talked to over a real connection."""
import ftplib
import io
import os
import sys
import threading

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "FTP_server_FTP_client"))
import client
import putftpdlib_server as server_module


@pytest.fixture
def port(tmp_path):
    (tmp_path / "users.ini").write_text(
        "# comment\nabdul 12345 abdul elradfmw\nbill 123456 my files elradfmw\nanonymous - public elr\n")
    server = server_module.make_server("127.0.0.1", 0, str(tmp_path / "users.ini"))
    (tmp_path / "abdul" / "notes.txt").write_text("private")
    (tmp_path / "public" / "hello.txt").write_text("hi")
    stop = threading.Event()

    def loop():
        while not stop.is_set():
            server.serve_forever(timeout=0.05, blocking=False)

    thread = threading.Thread(target=loop)
    thread.start()
    yield server.address[1]
    stop.set()
    thread.join()
    server.close_all()


def login(port, *who):
    ftp = ftplib.FTP()
    ftp.connect("127.0.0.1", port, timeout=5)
    ftp.login(*who)
    return ftp


def test_users_only_see_their_own_folder(port):
    assert login(port, "abdul", "12345").nlst() == ["notes.txt"]
    bill = login(port, "bill", "123456")
    assert bill.nlst() == []
    for path in ("../abdul", "/abdul"):
        with pytest.raises(ftplib.error_perm):
            bill.cwd(path)


def test_wrong_password_is_refused(port):
    with pytest.raises(ftplib.error_perm, match="530"):
        login(port, "abdul", "nope")


def test_anonymous_can_read_but_not_write(port):
    ftp = login(port)
    assert ftp.nlst() == ["hello.txt"]
    with pytest.raises(ftplib.error_perm, match="550"):
        ftp.storbinary("STOR new.txt", io.BytesIO(b"x"))


def test_upload_then_download(port, tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    ftp = login(port, "bill", "123456")
    ftp.storbinary("STOR song.txt", io.BytesIO(b"la la"))
    client.download(ftp, "song.txt")
    assert (tmp_path / "song.txt").read_bytes() == b"la la"


def test_failed_download_leaves_no_file(port, tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    with pytest.raises(ftplib.error_perm):
        client.download(login(port), "missing.txt")
    assert not list(tmp_path.glob("missing*"))


def test_bad_user_line_says_where(tmp_path):
    (tmp_path / "users.ini").write_text("abdul 12345\n")
    with pytest.raises(ValueError, match="line 1"):
        server_module.make_server("127.0.0.1", 0, str(tmp_path / "users.ini"))
