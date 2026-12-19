import {
  Injectable,
  OnApplicationShutdown,
  ServiceUnavailableException,
} from "@nestjs/common";
import { spawn, ChildProcess } from "node:child_process";
import path from "node:path";
import { existsSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import net from "node:net";
import { setTimeout as wait } from "node:timers/promises";
import mongoose, { Connection } from "mongoose";
import { settings, port } from "../../config/settings";
import { initializeHistory } from "../../modules/history/history.schema";

export function localPort(data: string, override = process.env.MONGO_PORT) {
  if (override) return port(override);
  const file = path.join(data, "native-mongo.port");
  if (!existsSync(file)) return settings.mongoPort;
  const value = port(readFileSync(file, "utf8").trim());
  if (!existsSync(path.join(data, "mongo-" + value, "WiredTiger")))
    throw Error(
      "Không tìm thấy dữ liệu ở cổng đã lưu. Kiểm tra native-mongo.port.",
    );
  return value;
}
export function mongoPath() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  if (process.platform === "win32") {
    for (const version of ["9.0", "8.2", "8.0", "7.0"]) {
      const bin = path.join(
        process.env.ProgramFiles || "C:/Program Files",
        "MongoDB/Server",
        version,
        "bin/mongod.exe",
      );
      if (existsSync(bin)) return bin;
    }
  }
  return "mongod";
}
function running(port: number) {
  return new Promise<boolean>((resolve) => {
    const sock = net.createConnection(port, "127.0.0.1");
    const end = (ok: boolean) => {
      sock.destroy();
      resolve(ok);
    };
    sock
      .setTimeout(600, () => end(false))
      .once("connect", () => end(true))
      .once("error", () => end(false));
  });
}
const unavailable =
  "Không kết nối được MongoDB. Kiểm tra cấu hình, cổng và replica set.";
@Injectable()
export class MongoStore implements OnApplicationShutdown {
  private active?: Promise<Connection>;
  private owned?: ChildProcess;
  private external = process.env.MONGODB_URI?.trim();
  private local?: { port: number; folder: string };
  connect() {
    if (!this.active)
      this.active = this.open().catch(async (err) => {
        await this.stopOwned();
        this.active = undefined;
        throw new ServiceUnavailableException(
          err instanceof ServiceUnavailableException
            ? err.message
            : unavailable,
        );
      });
    return this.active;
  }
  private admin() {
    return new mongoose.mongo.MongoClient(
      "mongodb://127.0.0.1:" + this.local!.port + "/?directConnection=true",
      {
        serverSelectionTimeoutMS: 1000,
        connectTimeoutMS: 900,
        socketTimeoutMS: 10000,
      },
    );
  }
  private async checkLocal(client: mongoose.mongo.MongoClient) {
    const admin = client.db("admin");
    const opts = await admin.command({ getCmdLineOpts: 1 });
    const folder = opts.parsed?.storage?.dbPath;
    if (!folder || realpathSync(folder) !== realpathSync(this.local!.folder))
      throw new ServiceUnavailableException(
        "Cổng đang dùng cho thư mục MongoDB khác.",
      );
    if (
      this.owned &&
      (await admin.command({ serverStatus: 1 })).pid !== this.owned.pid
    )
      throw new ServiceUnavailableException(
        "Tiến trình MongoDB khác đang dùng cổng.",
      );
  }
  private async startLocal() {
    const p = localPort(settings.data);
    const folder = path.join(settings.data, "mongo-" + p);
    this.local = { port: p, folder };
    let failed = false;
    if (!(await running(p))) {
      mkdirSync(folder, { recursive: true });
      this.owned = spawn(
        mongoPath(),
        [
          "--dbpath",
          folder,
          "--replSet",
          "examrs",
          "--port",
          String(p),
          "--bind_ip",
          "127.0.0.1",
          "--oplogSize",
          "128",
          "--wiredTigerCacheSizeGB",
          "0.25",
          "--logpath",
          folder + ".log",
          "--logappend",
        ],
        { windowsHide: true, stdio: "ignore" },
      );
      this.owned.on("error", () => {
        failed = true;
      });
    }
    const end = Date.now() + (this.owned ? 45000 : 7000);
    let initiated = false;
    while (Date.now() < end) {
      if (failed || (this.owned && this.owned.exitCode !== null))
        throw new ServiceUnavailableException(
          "Không mở được MongoDB. Kiểm tra mongod và nhật ký dữ liệu.",
        );
      const client = this.admin();
      try {
        const admin = client.db("admin");
        const hello = await admin.command({ hello: 1 });
        await this.checkLocal(client);
        if (this.owned && hello.isreplicaset && !hello.setName && !initiated) {
          await admin.command({
            replSetInitiate: {
              _id: "examrs",
              members: [{ _id: 0, host: "localhost:" + p }],
            },
          });
          initiated = true;
        }
        if (hello.setName === "examrs" && hello.isWritablePrimary)
          return (
            "mongodb://127.0.0.1:" +
            p +
            "/exam_timetabling?replicaSet=examrs&directConnection=true"
          );
      } catch (err) {
        if (!(
          err instanceof mongoose.mongo.MongoServerSelectionError ||
          err instanceof mongoose.mongo.MongoNetworkError
        ))
          throw err;
      } finally {
        await client.close();
      }
      await wait(200);
    }
    throw new ServiceUnavailableException(
      "MongoDB chưa sẵn sàng. Kiểm tra replica set examrs.",
    );
  }
  private async open() {
    const uri = this.external || (await this.startLocal());
    const db = mongoose.createConnection(uri, {
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 4000,
      socketTimeoutMS: 30000,
      appName: "ExamDesk",
    });
    try {
      await db.asPromise();
      if (!(await db.db!.admin().command({ hello: 1 })).setName)
        throw new ServiceUnavailableException(
          "MongoDB cần replica set để lưu lịch an toàn.",
        );
      await initializeHistory(db);
      return db;
    } catch (e) {
      await db.close();
      throw e;
    }
  }
  private async stopOwned() {
    const child = this.owned;
    if (!child?.pid || child.exitCode !== null || !this.local) return;
    const client = this.admin();
    try {
      await this.checkLocal(client);
      await client
        .db("admin")
        .command({ shutdown: 1, force: true, timeoutSecs: 2 });
    } catch {
      /* A normal shutdown closes the command socket. */
    } finally {
      await client.close();
    }
    for (let n = 0; n < 60 && child.exitCode === null; n++) await wait(150);
    this.owned = undefined;
  }
  async onApplicationShutdown() {
    const db = await this.active?.catch(() => undefined);
    await db?.close();
    await this.stopOwned();
  }
}
