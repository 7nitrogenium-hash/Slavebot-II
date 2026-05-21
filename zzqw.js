import { randomInt } from "node:crypto";

const CONFIG = {
  prefix: "ZZQW",
  timeZone: "Asia/Makassar",
  algorithmVersion: "SKYLINE-ZZQW-V2",
  allowLocalFallback: true,
};

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE = BigInt(ALPHABET.length);
const DATE_EPOCH_MS = Date.UTC(2020, 0, 1);
const DATE_TOKEN_LENGTH = 3;
const NONCE_LENGTH = 3;
const CORE_LENGTH = 15;
const DIGEST_LENGTH = 9;
const DATE_POSITIONS = [1, 6, 13];
const NONCE_POSITIONS = [2, 8, 12];

function pad2(value) {
  return String(value).padStart(2, "0");
}

function normalizeDateParts(year, month, day, source, timestampMs = Date.now()) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) {
    throw new Error("Invalid date response.");
  }

  return {
    year: y,
    month: m,
    day: d,
    iso: `${y}-${pad2(m)}-${pad2(d)}`,
    compact: `${y}${pad2(m)}${pad2(d)}`,
    weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
    timestampMs: Number(timestampMs) || Date.now(),
    source,
  };
}

function datePartsFromDate(date, source) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("Invalid server date.");
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: CONFIG.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = {};
  for (const item of formatter.formatToParts(date)) {
    if (item.type !== "literal") {
      parts[item.type] = item.value;
    }
  }

  const wallClockMs = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour || 0),
    Number(parts.minute || 0),
    Number(parts.second || 0),
  );

  return normalizeDateParts(parts.year, parts.month, parts.day, source, wallClockMs);
}

function timestampFromPayload(payload) {
  if (!payload) {
    return Date.now();
  }

  const hasClockFields =
    payload.hour !== undefined ||
    payload.hours !== undefined ||
    payload.minute !== undefined ||
    payload.minutes !== undefined ||
    payload.seconds !== undefined ||
    payload.second !== undefined;

  if (payload.year && payload.month && payload.day && hasClockFields) {
    return Date.UTC(
      Number(payload.year),
      Number(payload.month) - 1,
      Number(payload.day),
      Number(payload.hour || payload.hours || 0),
      Number(payload.minute || payload.minutes || 0),
      Number(payload.seconds || payload.second || 0),
      Number(payload.milliSeconds || payload.milliseconds || 0),
    );
  }

  if (Number.isFinite(Number(payload.unixtime))) {
    return Number(payload.unixtime) * 1000;
  }

  if (Number.isFinite(Number(payload.timestamp))) {
    const timestamp = Number(payload.timestamp);
    return timestamp > 9999999999 ? timestamp : timestamp * 1000;
  }

  const isoValue = payload.utc_datetime || payload.datetime || payload.dateTime || payload.currentDateTime;
  if (isoValue) {
    const date = new Date(isoValue);
    if (!Number.isNaN(date.getTime())) {
      return date.getTime();
    }
  }

  if (payload.year && payload.month && payload.day) {
    return Date.UTC(Number(payload.year), Number(payload.month) - 1, Number(payload.day));
  }

  return Date.now();
}

function parseOnlineDate(payload, source) {
  if (payload && payload.year && payload.month && payload.day) {
    return normalizeDateParts(payload.year, payload.month, payload.day, source, timestampFromPayload(payload));
  }

  const isoValue = payload && (payload.utc_datetime || payload.datetime || payload.dateTime || payload.currentDateTime);
  if (isoValue) {
    return datePartsFromDate(new Date(isoValue), source);
  }

  throw new Error(`Unsupported date format from ${source}.`);
}

async function requestJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

export async function getActiveOnlineDate() {
  const endpoints = [
    {
      name: "TimeAPI.io",
      url: `https://timeapi.io/api/Time/current/zone?timeZone=${encodeURIComponent(CONFIG.timeZone)}`,
    },
    {
      name: "WorldTimeAPI timezone",
      url: `https://worldtimeapi.org/api/timezone/${CONFIG.timeZone}`,
    },
    {
      name: "WorldTimeAPI IP",
      url: "https://worldtimeapi.org/api/ip",
    },
  ];

  for (const endpoint of endpoints) {
    try {
      const payload = await requestJson(endpoint.url);
      return parseOnlineDate(payload, endpoint.name);
    } catch (error) {
      // Try the next server.
    }
  }

  if (CONFIG.allowLocalFallback) {
    return datePartsFromDate(new Date(), "Local fallback");
  }

  throw new Error("Unable to fetch the active date.");
}

function hash64(input) {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= BigInt(input.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
    hash ^= hash >> 32n;
  }
  return BigInt.asUintN(64, hash);
}

function streamChars(seed, length) {
  let output = "";
  let block = 0;

  while (output.length < length) {
    let value = hash64(`${seed}|${block}`);
    for (let index = 0; index < 11 && output.length < length; index += 1) {
      output += ALPHABET[Number(value % BASE)];
      value /= BASE;
      if (value === 0n) {
        value = hash64(`${seed}|${block}|${index}`);
      }
    }
    block += 1;
  }

  return output;
}

function encodeBase(value, length) {
  let number = BigInt(value);
  let output = "";
  for (let index = 0; index < length; index += 1) {
    output = ALPHABET[Number(number % BASE)] + output;
    number /= BASE;
  }
  return output;
}

function daysFromDateParts(dateParts) {
  return Math.floor((Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day) - DATE_EPOCH_MS) / 86400000);
}

function encodeDateToken(dateParts) {
  const days = daysFromDateParts(dateParts);
  const max = ALPHABET.length ** DATE_TOKEN_LENGTH;
  if (days < 0 || days >= max) {
    throw new Error("The active date is outside the supported range.");
  }
  return encodeBase(days, DATE_TOKEN_LENGTH);
}

function randomNonce() {
  return randomInt(0, ALPHABET.length ** NONCE_LENGTH);
}

function maskIndexes() {
  return streamChars(`${CONFIG.algorithmVersion}:static-mask:${CONFIG.timeZone}`, CORE_LENGTH)
    .split("")
    .map((char) => ALPHABET.indexOf(char));
}

function rotateCore(core, direction) {
  const masks = maskIndexes();

  return core
    .split("")
    .map((char, index) => {
      const current = ALPHABET.indexOf(char);
      if (current < 0) {
        throw new Error("The code contains unsupported Skyline characters.");
      }
      const delta = masks[index] + index * 11;
      const next =
        direction === "forward"
          ? (current + delta) % ALPHABET.length
          : (current - delta + ALPHABET.length * 3) % ALPHABET.length;
      return ALPHABET[next];
    })
    .join("");
}

function weaveCore(dateToken, nonceText, digest) {
  const output = Array(CORE_LENGTH).fill("");
  DATE_POSITIONS.forEach((position, index) => {
    output[position] = dateToken[index];
  });

  NONCE_POSITIONS.forEach((position, index) => {
    output[position] = nonceText[index];
  });

  let digestIndex = 0;
  for (let index = 0; index < output.length; index += 1) {
    if (!output[index]) {
      output[index] = digest[digestIndex];
      digestIndex += 1;
    }
  }

  return output.join("");
}

function buildCore(dateParts, nonceText) {
  const dateToken = encodeDateToken(dateParts);
  const seed = [
    CONFIG.algorithmVersion,
    CONFIG.timeZone,
    dateParts.compact,
    dateParts.weekday,
    dateToken,
    nonceText,
  ].join(":");
  const digest = streamChars(`${seed}:digest`, DIGEST_LENGTH);
  const woven = weaveCore(dateToken, nonceText, digest);
  return rotateCore(woven, "forward");
}

function formatCode(core) {
  return `${CONFIG.prefix}-${core.slice(0, 5)}-${core.slice(5, 10)}-${core.slice(10, 15)}`;
}

export function msUntilNextOnlineDay(dateParts) {
  const nowMs = Number(dateParts && dateParts.timestampMs) || Date.now();
  const nextDayMs = Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day + 1);
  return Math.max(0, nextDayMs - nowMs);
}

export function formatDuration(ms) {
  const safeMs = Math.max(0, ms);
  const totalMinutes = Math.ceil(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) {
    return `${minutes}m`;
  }
  return `${hours}h ${minutes}m`;
}

export function createCode(dateParts) {
  const nonceText = encodeBase(randomNonce(), NONCE_LENGTH);
  return formatCode(buildCore(dateParts, nonceText));
}
