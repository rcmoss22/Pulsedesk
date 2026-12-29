import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";

export type Storyboard = {
  slug: string;
  commercial: boolean;
  scenes: Array<{ durationSec: number; text: string }>;
};

function run(command: string, args: string[], timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`${command} timed out`));
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(`${command} failed: ${stderr.slice(-1200)}`));
    });
  });
}

export function wrapCaption(text: string, width = 22): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (word.length > width) throw new Error("Caption overflowed the safe area.");
    const next = current ? `${current} ${word}` : word;
    if (next.length > width) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  if (lines.length === 0 || lines.length > 4) throw new Error("Caption overflowed the safe area.");
  return lines;
}

function stamp(seconds: number): string {
  const whole = Math.floor(seconds);
  const h = String(Math.floor(whole / 3600)).padStart(2, "0");
  const m = String(Math.floor((whole % 3600) / 60)).padStart(2, "0");
  const s = String(whole % 60).padStart(2, "0");
  return `${h}:${m}:${s}.000`;
}

export async function probeMedia(file: string) {
  const stdout = await run(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,pix_fmt", "-show_entries", "format=duration", "-of", "json", file],
    15000,
  );
  const parsed = JSON.parse(stdout) as {
    streams: Array<{ codec_name: string; width: number; height: number; pix_fmt: string }>;
    format: { duration: string };
  };
  const stream = parsed.streams[0];
  if (!stream) throw new Error("No video stream.");
  if (stream.codec_name !== "h264" || stream.width !== 1080 || stream.height !== 1920 || stream.pix_fmt !== "yuv420p") {
    throw new Error(`Unexpected video format ${JSON.stringify(stream)}`);
  }
  return { ...stream, duration: Number(parsed.format.duration) };
}

export async function renderVertical(storyboard: Storyboard, outDir: string) {
  if (!/^[a-z0-9-]+$/.test(storyboard.slug)) throw new Error("Unsafe storyboard slug.");
  await mkdir(outDir, { recursive: true });
  const mp4 = path.join(outDir, `${storyboard.slug}.mp4`);
  const poster = path.join(outDir, `${storyboard.slug}.jpg`);
  const vtt = path.join(outDir, `${storyboard.slug}.vtt`);
  const duration = storyboard.scenes.reduce((sum, scene) => sum + scene.durationSec, 0);
  if (duration < 6 || duration > 35) throw new Error("Storyboard duration is outside the allowed range.");

  const filters: string[] = [];
  let cursor = 0;
  const cues = ["WEBVTT", ""];
  for (const [sceneIndex, scene] of storyboard.scenes.entries()) {
    const lines = wrapCaption(scene.text);
    for (const [lineIndex, line] of lines.entries()) {
      const textFile = path.join(outDir, `${storyboard.slug}-${sceneIndex}-${lineIndex}.txt`);
      await writeFile(textFile, line, "utf8");
      filters.push(
        `drawtext=fontfile=${FONT}:textfile=${textFile}:fontsize=60:fontcolor=white:x=(w-text_w)/2:y=${1120 + lineIndex * 80}:enable='between(t\\,${cursor}\\,${cursor + scene.durationSec})'`,
      );
    }
    if (storyboard.commercial) {
      const adFile = path.join(outDir, `${storyboard.slug}-ad.txt`);
      await writeFile(adFile, "Ad", "utf8");
      filters.push(
        `drawtext=fontfile=${FONT}:textfile=${adFile}:fontsize=72:fontcolor=0xF4C56A:x=80:y=180:enable='between(t\\,${cursor}\\,${cursor + scene.durationSec})'`,
      );
    }
    cues.push(`${stamp(cursor)} --> ${stamp(cursor + scene.durationSec)}`, scene.text, "");
    cursor += scene.durationSec;
  }

  await run(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=0x172033:s=1080x1920:d=${duration}:r=30`,
      "-vf",
      filters.join(","),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      mp4,
    ],
    120000,
  );
  await run("ffmpeg", ["-y", "-ss", "0.2", "-i", mp4, "-frames:v", "1", poster], 30000);
  await writeFile(vtt, `${cues.join("\n")}\n`, "utf8");
  const probe = await probeMedia(mp4);
  const bytes = await readFile(mp4);
  return {
    mp4,
    poster,
    vtt,
    duration: probe.duration,
    checksum: createHash("sha256").update(bytes).digest("hex"),
    probe,
  };
}
