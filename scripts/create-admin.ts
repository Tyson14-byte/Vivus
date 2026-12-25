/**
 * Creates an admin account. There is NO seeded admin and NO default password:
 * the only way an account exists is by running this command on the server.
 *
 * Usage:
 *   npm run admin:create
 *   npm run admin:create -- --email you@example.com
 *   VIVUS_ADMIN_PASSWORD='…' npm run admin:create -- --email you@example.com
 *
 * Prefer the interactive prompts: passing a password as a command-line
 * argument can leave it in your shell history and the process list.
 */
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { newAdminId } from "../src/lib/admin";
import { getDb } from "../src/lib/db";
import { hashPassword, validatePasswordStrength } from "../src/lib/security/passwords";
import {
  generateTotpSecret,
  otpauthUri,
} from "../src/lib/security/totp";

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function parseArgs(argv: string[]): { email?: string; password?: string } {
  const out: { email?: string; password?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--email" || arg === "-e") {
      out.email = argv[++i];
    } else if (arg.startsWith("--email=")) {
      out.email = arg.slice("--email=".length);
    } else if (arg === "--password" || arg === "-p") {
      out.password = argv[++i];
    } else if (arg.startsWith("--password=")) {
      out.password = arg.slice("--password=".length);
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: npm run admin:create -- [--email <email>] [--password <password>]\n" +
          "If options are omitted you will be prompted. The password may also be\n" +
          "supplied through VIVUS_ADMIN_PASSWORD for automated provisioning.",
      );
      process.exit(0);
    } else if (!arg.startsWith("-") && !out.email) {
      out.email = arg;
    } else if (!arg.startsWith("-") && !out.password) {
      out.password = arg;
    } else {
      fail(`Unrecognized argument: ${arg}`);
    }
  }
  return out;
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    !/[\r\n]/.test(email)
  );
}

/** Reads a line without echoing it (TTY), or a plain line when piped. */
function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    if (!stdin.isTTY) {
      const rl = createInterface({ input: stdin, terminal: false });
      void rl.question("").then((answer) => {
        rl.close();
        stdout.write("\n");
        resolve(answer);
      });
      return;
    }

    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";

    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\u0003") {
          // Ctrl+C
          stdout.write("\n");
          cleanup();
          process.exit(130);
        } else if (ch === "\r" || ch === "\n") {
          stdout.write("\n");
          cleanup();
          resolve(value);
          return;
        } else if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            stdout.write("\b \b");
          }
        } else if (ch >= " " && ch !== "\u001b") {
          value += ch;
          stdout.write("*");
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const interactive = Boolean(process.stdin.isTTY);

  let email = normalizeEmail(args.email ?? "");
  if (!email) {
    if (!interactive) {
      fail("Email is required when not running interactively. Use --email you@example.com.");
    }
    const rl = createInterface({ input, output });
    email = normalizeEmail(await rl.question("Admin email: "));
    rl.close();
  }
  if (!isValidEmail(email)) {
    fail("Please enter a valid email address.");
  }

  let password =
    args.password ?? (process.env.VIVUS_ADMIN_PASSWORD || "") ?? "";
  const passwordFromEnv = !args.password && Boolean(process.env.VIVUS_ADMIN_PASSWORD);

  if (!password) {
    if (!interactive) {
      fail(
        "Password is required when not running interactively. Set VIVUS_ADMIN_PASSWORD or pass --password.",
      );
    }
    password = await promptHidden(
      "Password (min 12 chars, 3 of: lower, upper, digit, symbol): ",
    );
    if (!password) fail("Password cannot be empty.");
    const confirm = await promptHidden("Repeat password: ");
    if (confirm !== password) fail("Passwords did not match. Nothing was created.");
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) fail(strengthError);

  const db = getDb();
  try {
    const existing = db
      .prepare("SELECT id FROM admin_users WHERE email = ?")
      .get(email) as { id: string } | undefined;
    if (existing) {
      fail(
        `An admin with ${email} already exists. Use a different email or remove the old account from the database first.`,
      );
    }

    const passwordHash = await hashPassword(password);
    const totpSecret = generateTotpSecret();
    const now = Date.now();
    db.prepare(
      `INSERT INTO admin_users (id, email, password_hash, totp_secret, totp_last_step, created_at, last_login_at)
       VALUES (?, ?, ?, ?, NULL, ?, NULL)`,
    ).run(newAdminId(), email, passwordHash, totpSecret, now);

    const uri = otpauthUri(email, totpSecret);
    const count = (
      db.prepare("SELECT COUNT(*) AS n FROM admin_users").get() as { n: number }
    ).n;

    console.log("\n✓ Admin account created\n");
    console.log(`  Email : ${email}`);
    console.log("  Login : /admin  (email + password + 6-digit authenticator code)\n");
    console.log("Add this account to an authenticator app (Google Authenticator, Aegis, 1Password…).");
    console.log("Scan the URI as a QR code, or type the setup key manually:\n");
    console.log(`  Setup key : ${totpSecret}`);
    console.log(`  otpauth   : ${uri}\n`);
    console.log("Keep this key private — anyone with it can generate login codes.");
    console.log("Vivus cannot recover it. Store it in your password manager now.");
    if (!passwordFromEnv && args.password) {
      console.log(
        "\nNote: the password was passed as an argument. Clearing it from your shell history is recommended.",
      );
    }
    console.log(`\nAdmin accounts in this database: ${count}`);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
