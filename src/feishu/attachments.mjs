// @ts-check
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { extname, join } from "node:path";
/**
 * @typedef {object} FeishuImageInput
 * @property {"image"} type
 * @property {string} data base64 编码的图片内容
 * @property {string} mimeType
 */
export const FEISHU_TEMP_DIR = join(homedir(), ".feishu-temp");
const SUPPORTED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const SUPPORTED_TEXT_EXT = new Set([
    ".txt", ".md", ".csv", ".json", ".log",
    ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx",
    ".py", ".java", ".go", ".rs", ".rb", ".php", ".swift",
    ".kt", ".kts", ".scala", ".sh", ".bash", ".zsh",
    ".sql", ".yaml", ".yml", ".xml", ".html", ".css", ".scss",
    ".less", ".vue", ".svelte", ".toml", ".ini", ".conf", ".env",
    ".c", ".cc", ".cpp", ".h", ".hpp", ".cs",
]);
const SUPPORTED_TEXT_BASENAME = new Set(["dockerfile", "makefile", ".gitignore"]);
const MAX_TEXT_FILE_BYTES = 800_000;
const MAX_TEXT_FILE_CHARS = 16_000;
/**
 * @param {Buffer} bytes
 * @param {string} [fileName]
 * @param {string} [dir]
 * @returns {Promise<string>}
 */
export async function saveFeishuFile(bytes, fileName, dir = FEISHU_TEMP_DIR) {
    await mkdir(dir, { recursive: true });
    const target = join(dir, `${randomUUID()}${fileExtension(fileName)}`);
    await writeFile(target, bytes, { mode: 0o600 });
    return target;
}
function fileExtension(fileName) {
    if (!fileName)
        return "";
    const ext = extname(fileName);
    return /^\.[A-Za-z0-9]{1,16}$/.test(ext) ? ext.toLowerCase() : "";
}
/**
 * @param {string | undefined} mimeType
 * @returns {boolean}
 */
export function isSupportedImageMime(mimeType) {
    return Boolean(mimeType && SUPPORTED_IMAGE_MIME.has(mimeType));
}
/** @param {string} fileName @returns {boolean} */
export function isSupportedTextFile(fileName) {
    const lower = fileName.toLowerCase();
    if (SUPPORTED_TEXT_BASENAME.has(lower))
        return true;
    const idx = lower.lastIndexOf(".");
    if (idx < 0)
        return false;
    return SUPPORTED_TEXT_EXT.has(lower.slice(idx));
}
/**
 * @param {string} fileName
 * @param {Buffer} bytes
 * @returns {{ ok: true, text: string, truncated: boolean } | { ok: false }}
 */
export function decodeTextFile(fileName, bytes) {
    const slice = bytes.length > MAX_TEXT_FILE_BYTES ? bytes.subarray(0, MAX_TEXT_FILE_BYTES) : bytes;
    if (looksBinary(slice))
        return { ok: false };
    const text = slice.toString("utf8");
    const truncated = text.length > MAX_TEXT_FILE_CHARS || bytes.length > MAX_TEXT_FILE_BYTES;
    return { ok: true, text: text.slice(0, MAX_TEXT_FILE_CHARS), truncated };
}
/**
 * @param {Buffer} bytes
 * @param {string} [headerMime]
 * @returns {string | undefined}
 */
export function detectImageMime(bytes, headerMime) {
    if (headerMime && SUPPORTED_IMAGE_MIME.has(headerMime))
        return headerMime;
    if (bytes.length >= 12) {
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
            return "image/png";
        if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
            return "image/jpeg";
        if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
            bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50)
            return "image/webp";
    }
    return undefined;
}
/** @param {string} fileName @returns {string} */
export function detectCodeLanguage(fileName) {
    const lower = fileName.toLowerCase();
    const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".")) : "";
    const mapping = {
        ".js": "javascript", ".mjs": "javascript", ".cjs": "javascript",
        ".ts": "typescript", ".tsx": "tsx", ".jsx": "jsx",
        ".py": "python", ".java": "java", ".go": "go", ".rs": "rust", ".rb": "ruby",
        ".php": "php", ".swift": "swift", ".kt": "kotlin", ".kts": "kotlin",
        ".scala": "scala", ".sh": "bash", ".bash": "bash", ".zsh": "bash",
        ".sql": "sql", ".yaml": "yaml", ".yml": "yaml", ".xml": "xml",
        ".html": "html", ".css": "css", ".scss": "scss", ".less": "less",
        ".vue": "vue", ".svelte": "svelte", ".toml": "toml", ".ini": "ini",
        ".conf": "conf", ".env": "bash", ".c": "c", ".cc": "cpp", ".cpp": "cpp",
        ".h": "c", ".hpp": "cpp", ".cs": "csharp", ".md": "markdown",
        ".json": "json", ".csv": "csv", ".txt": "text", ".log": "text",
    };
    if (lower === "dockerfile")
        return "dockerfile";
    if (lower === "makefile")
        return "makefile";
    return mapping[ext] || "text";
}
function looksBinary(bytes) {
    if (!bytes.length)
        return false;
    let controlCount = 0;
    const sampleLen = Math.min(bytes.length, 4096);
    for (let i = 0; i < sampleLen; i += 1) {
        const ch = bytes[i];
        if (ch === 0)
            return true;
        if (ch < 8 || (ch > 13 && ch < 32))
            controlCount += 1;
    }
    return controlCount / sampleLen > 0.08;
}
