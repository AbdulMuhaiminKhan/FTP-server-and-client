// Acts out client.py talking to putftpdlib_server.py. Replies are the real server's, recorded with ftplib's debug output.
const USERS = {
  abdul: { password: "12345", perm: "elradfmw" },
  bill: { password: "123456", perm: "elradfmw" },
  anonymous: { password: "anonymous@", perm: "elr" }, // what ftplib sends when no password is given
};
const FOLDERS = {
  "abdul": {
    "4.jpeg": 9973
  },
  "bill": {
    "2.jpg": 47866,
    "3.jpg": 44053,
    "500.jpg": 46496,
    "599.jpg": 26690
  },
  "anonymous": {
    "1.jpg": 4755,
    "2.jpg": 47866,
    "3.jpg": 44053,
    "4.jpeg": 9973,
    "500.jpg": 46496,
    "599.jpg": 26690,
    "fps.jpg.webp": 37840,
    "images.jpeg": 8538,
    "ip.jpeg": 8292,
    "kot.ppm.png": 432041,
    "vader.jpg": 60695
  }
};
const LOCAL_FILES = { "notes.txt": 418 };

const $ = id => document.getElementById(id);
let user = null;
const downloaded = new Set();

function print(text, isInput) {
  const line = document.createElement("div");
  if (isInput) {
    const b = document.createElement("b");
    b.textContent = "ftp> ";
    line.append(b);
  }
  line.append(text);
  $("screen").append(line);
  $("screen").scrollTop = $("screen").scrollHeight;
}

function wire(who, text, leak) {
  const item = document.createElement("li"), side = document.createElement("span");
  side.textContent = who;
  item.className = (who === "client" ? "you" : "") + (leak ? " leak" : "");
  item.append(side, text);
  $("wire").append(item);
  $("wire").scrollTop = $("wire").scrollHeight;
}
const send = (text, leak) => wire("client", text, leak);
const reply = text => { wire("server", text); return text; };

// Passive mode: the server names a second port, and the file or listing travels over that.
function openData(type) {
  send("TYPE " + type);
  reply(`200 Type set to: ${type === "A" ? "ASCII" : "Binary"}.`);
  const port = 49152 + Math.floor(Math.random() * 16000);
  send("PASV");
  reply(`227 Entering passive mode (127,0,0,1,${port >> 8},${port & 255}).`);
}
function transfer(command) {
  send(command);
  reply("125 Data connection already open. Transfer starting.");
  reply("226 Transfer complete.");
}

const files = () => FOLDERS[user];
const cleaned = name => name.replace(/^(\.?\/)+/, "");

const COMMANDS = {
  ls() {
    openData("A");
    transfer("LIST");
    for (const [name, size] of Object.entries(files())) print(`-rw-r--r--   1 ftp  ftp ${String(size).padStart(9)}  ${name}`);
  },
  pwd() {
    send("PWD");
    reply('257 "/" is the current directory.');
    print("/");
  },
  cd(path) {
    const up = /^(\.\.\/?|\/|\.\/?)+$/.test(path);
    send(path === ".." ? "CDUP" : "CWD " + path);
    if (up) {
      reply('250 "/" is the current directory.');
      send("PWD");
      reply('257 "/" is the current directory.');
      print("Changed to /");
    } else print("Error: " + reply(cleaned(path) in files() ? "550 Not a directory." : "550 No such file or directory."));
  },
  get(name) {
    openData("I");
    if (!(cleaned(name) in files())) {
      send("RETR " + name);
      return print("Error: " + reply("550 No such file or directory."));
    }
    transfer("RETR " + name);
    downloaded.add(cleaned(name));
    print("Downloaded " + cleaned(name));
  },
  put(name) {
    if (!(name in LOCAL_FILES) && !downloaded.has(name)) return print(`Error: Local file '${name}' not found.`);
    openData("I");
    if (!USERS[user].perm.includes("w")) {
      send("STOR " + name);
      return print("Error: " + reply("550 Not enough privileges."));
    }
    transfer("STOR " + name);
    files()[name] = LOCAL_FILES[name] ?? Object.values(FOLDERS).find(f => name in f)[name];
    print("Uploaded " + name);
  },
  help() {
    print("Available commands: ls, pwd, cd <dir>, get <file>, put <file>, quit, exit");
  },
};

function login(name) {
  if (user) quit();
  $("screen").replaceChildren();
  $("wire").replaceChildren();
  user = name;
  const { password } = USERS[name];
  print("Connecting to localhost:2121...");
  reply("220 Welcome to our server");
  send("USER " + name);
  reply("331 Username ok, send password.");
  send("PASS " + password, name !== "anonymous");
  reply("230 Login successful.");
  print(`Connected to localhost:2121 as ${name}`);
  document.querySelectorAll(".who button").forEach(b => b.setAttribute("aria-pressed", b.dataset.user === name));
  $("line").disabled = false;
  $("line").placeholder = "Type help, or use a button below";
  const other = name === "bill" ? "abdul" : "bill";
  $("hints").replaceChildren(...["ls", "get " + Object.keys(files())[0], "put notes.txt", "cd /" + other, "quit"].map(text => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = () => run(text);
    return b;
  }));
}

function quit() {
  send("QUIT");
  reply("221 Goodbye.");
  print("Disconnecting...");
  user = null;
  $("line").disabled = true;
  $("line").placeholder = "Pick a user to log in again";
  $("hints").replaceChildren();
  document.querySelectorAll(".who button").forEach(b => b.setAttribute("aria-pressed", false));
}

function run(text) {
  text = text.trim();
  if (!text || !user) return;
  print(text, true);
  const [, name, argument = ""] = text.match(/^(\S+)\s*(.*)$/);
  if (/^(quit|exit)$/i.test(name)) return quit();
  const needsArgument = ["cd", "get", "put"].includes(name);
  if (Object.hasOwn(COMMANDS, name) && needsArgument === Boolean(argument)) COMMANDS[name](argument);
  else print("Unknown command. Type 'help' for available commands.");
}

document.querySelector(".who").addEventListener("click", e => {
  if (!e.target.dataset.user) return;
  login(e.target.dataset.user);
  if (matchMedia("(hover: hover)").matches) $("line").focus({ preventScroll: true });
});
$("prompt").addEventListener("submit", e => {
  e.preventDefault();
  run($("line").value);
  $("line").value = "";
});
login("abdul");
