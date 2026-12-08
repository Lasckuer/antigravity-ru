#!/usr/bin/env node
'use strict';

/**
 * Verified self-updater for Antigravity RU (zero external dependencies, zero eval).
 *
 * Security invariants:
 *   - Only fetches immutable GitHub Releases (never pulls mutable main branch)
 *   - Strict HTTPS host allowlist for all downloads & redirects
 *   - Verifies SHA-256 checksums against SHA256SUMS.txt BEFORE replacing any local file
 *   - Preserves user src/custom-dict.json and only runs `npm ci --ignore-scripts` if lockfile changed
 *   - Refuses to overwrite a local `.git` dev checkout unless `--force` is explicitly passed
 *
 * Usage:
 *   node update.cjs                  Check GitHub Releases, verify SHA-256, update, patch & restart IDE
 *   node update.cjs --check          Only check whether a newer release is available
 *   node update.cjs --tag v1.4.0     Install/switch to a specific release tag
 *   node update.cjs --no-restart     Do not automatically close/relaunch running Antigravity
 *   node update.cjs --force          Force update even if already on the same version or inside a .git repo
 */

const crypto = require('crypto');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const REPO = 'Lasckuer/antigravity-ru';
const TAG_RE = /^v\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$/;
const ALLOWED_DOWNLOAD_HOSTS = new Set([
    'api.github.com',
    'github.com',
    'objects.githubusercontent.com',
    'release-assets.githubusercontent.com',
    'codeload.github.com'
]);

function readLocalVersion(rootDir = ROOT) {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
        return typeof pkg.version === 'string' ? pkg.version.trim() : '0.0.0';
    } catch {
        return '0.0.0';
    }
}

function parseSemVer(ver) {
    const clean = String(ver || '').trim().replace(/^v/i, '');
    const m = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
    if (!m) return null;
    return {
        major: parseInt(m[1], 10),
        minor: parseInt(m[2], 10),
        patch: parseInt(m[3], 10),
        pre: m[4] || ''
    };
}

function compareSemVer(a, b) {
    const pa = parseSemVer(a);
    const pb = parseSemVer(b);
    if (!pa || !pb) return 0;
    if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
    if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
    if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;
    if (pa.pre === pb.pre) return 0;
    if (!pa.pre) return 1;
    if (!pb.pre) return -1;
    return pa.pre.localeCompare(pb.pre);
}

function parseSha256Sums(text) {
    const map = Object.create(null);
    for (const rawLine of String(text || '').split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const m = line.match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
        if (m) {
            map[m[2].trim()] = m[1].toLowerCase();
        }
    }
    return map;
}

function isAllowedDownloadUrl(rawUrl) {
    try {
        const u = new URL(rawUrl);
        return u.protocol === 'https:' && ALLOWED_DOWNLOAD_HOSTS.has(u.hostname.toLowerCase());
    } catch {
        return false;
    }
}

function sha256File(filePath) {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function httpsRequestRaw(urlStr, { timeoutMs = 10000, maxRedirects = 5 } = {}) {
    return new Promise((resolve, reject) => {
        if (!isAllowedDownloadUrl(urlStr)) {
            reject(new Error(`Blocked disallowed download URL: ${urlStr}`));
            return;
        }

        const req = https.get(urlStr, {
            headers: { 'User-Agent': 'antigravity-ru-updater' },
            timeout: timeoutMs
        }, (res) => {
            const status = res.statusCode || 0;
            if (status >= 300 && status < 400 && res.headers.location) {
                res.resume();
                if (maxRedirects <= 0) {
                    reject(new Error(`Too many redirects fetching ${urlStr}`));
                    return;
                }
                const nextUrl = new URL(res.headers.location, urlStr).toString();
                httpsRequestRaw(nextUrl, { timeoutMs, maxRedirects: maxRedirects - 1 }).then(resolve, reject);
                return;
            }
            if (status < 200 || status >= 300) {
                res.resume();
                reject(new Error(`HTTP ${status} fetching ${urlStr}`));
                return;
            }
            resolve(res);
        });

        req.on('timeout', () => {
            req.destroy(new Error(`Request timed out after ${timeoutMs}ms: ${urlStr}`));
        });
        req.on('error', reject);
    });
}

async function fetchText(urlStr, opts) {
    const res = await httpsRequestRaw(urlStr, opts);
    return new Promise((resolve, reject) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', reject);
    });
}

async function downloadToFile(urlStr, destPath, opts) {
    const res = await httpsRequestRaw(urlStr, opts);
    return new Promise((resolve, reject) => {
        const out = fs.createWriteStream(destPath);
        res.pipe(out);
        out.on('finish', () => out.close(() => resolve(destPath)));
        out.on('error', reject);
        res.on('error', reject);
    });
}

async function fetchLatestReleaseTag({ timeoutMs = 2500 } = {}) {
    const raw = await fetchText(`https://api.github.com/repos/${REPO}/releases/latest`, { timeoutMs });
    const meta = JSON.parse(raw);
    const tag = String((meta && meta.tag_name) || '').trim();
    if (!TAG_RE.test(tag)) {
        throw new Error(`Invalid release tag from GitHub API: '${tag}'`);
    }
    return tag;
}

function extractTarGz(archivePath, destDir) {
    fs.mkdirSync(destDir, { recursive: true });
    execFileSync('tar', ['-xzf', archivePath, '-C', destDir], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
    });
}

function copyReleaseTree(sourceRoot, targetDir) {
    // Preserve user custom dictionary if present
    const customDictPath = path.join(targetDir, 'src', 'custom-dict.json');
    const savedCustomDict = fs.existsSync(customDictPath) ? fs.readFileSync(customDictPath) : null;

    const entries = fs.readdirSync(sourceRoot, { withFileTypes: true });
    for (const entry of entries) {
        if (entry.name === '.git' || entry.name === 'node_modules') continue;
        const src = path.join(sourceRoot, entry.name);
        const dst = path.join(targetDir, entry.name);
        if (entry.isDirectory()) {
            if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
            fs.cpSync(src, dst, { recursive: true });
        } else {
            fs.copyFileSync(src, dst);
        }
    }

    if (savedCustomDict) {
        fs.mkdirSync(path.dirname(customDictPath), { recursive: true });
        fs.writeFileSync(customDictPath, savedCustomDict);
    }
}

function isGitRepoClean(rootDir) {
    try {
        const out = execFileSync('git', ['status', '--porcelain'], {
            cwd: rootDir,
            windowsHide: true,
            encoding: 'utf8',
            timeout: 4000,
            stdio: ['ignore', 'pipe', 'ignore']
        });
        return String(out || '').trim().length === 0;
    } catch {
        return false;
    }
}

async function checkAndUpdate(options = {}) {
    const rootDir = options.rootDir || ROOT;
    const targetTag = options.targetTag ? String(options.targetTag).trim() : '';
    const checkOnly = Boolean(options.checkOnly);
    const force = Boolean(options.force);
    const allowGit = Boolean(options.allowGit);
    const restart = options.restart !== undefined ? Boolean(options.restart) : true;
    const applyPatch = options.applyPatch !== undefined ? Boolean(options.applyPatch) : true;
    const timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 4000;
    const silent = Boolean(options.silent);
    const log = (msg) => { if (!silent) console.log(`[update] ${msg}`); };

    const currentVer = readLocalVersion(rootDir);
    const isGitRepo = fs.existsSync(path.join(rootDir, '.git'));

    if (!checkOnly && !force && !allowGit && isGitRepo) {
        log(`Detected local .git dev repository (v${currentVer}) — skipping self-overwrite (pass --force or --allow-git).`);
        return { updated: false, reason: 'dev-repo', currentVer };
    }

    let releaseTag = targetTag;
    if (!releaseTag) {
        releaseTag = await fetchLatestReleaseTag({ timeoutMs });
    }
    if (!TAG_RE.test(releaseTag)) {
        throw new Error(`Invalid release tag format: '${releaseTag}'`);
    }

    const cmp = compareSemVer(releaseTag, currentVer);

    // Safe 1-click self-update path for local git clones (triggered from in-panel ↑ vX.Y.Z button via --allow-git)
    if (!checkOnly && isGitRepo && allowGit && !force) {
        const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const prevLockPath = path.join(rootDir, 'package-lock.json');
        const prevLockHash = fs.existsSync(prevLockPath) ? sha256File(prevLockPath) : '';

        if (cmp > 0) {
            if (!isGitRepoClean(rootDir)) {
                log('Local .git repository has uncommitted changes — refusing to overwrite.');
                return { updated: false, reason: 'dirty-repo', currentVer, latestTag: releaseTag };
            }
            log(`Fast-forwarding git clone to ${releaseTag}...`);
            execFileSync('git', ['fetch', '--tags', 'origin'], {
                cwd: rootDir,
                windowsHide: true,
                timeout: 20000,
                stdio: silent ? 'ignore' : 'inherit'
            });
            execFileSync('git', ['pull', '--ff-only'], {
                cwd: rootDir,
                windowsHide: true,
                timeout: 20000,
                stdio: silent ? 'ignore' : 'inherit'
            });
        }

        const nextLockHash = fs.existsSync(prevLockPath) ? sha256File(prevLockPath) : '';
        const asarInstalled = fs.existsSync(path.join(rootDir, 'node_modules', '@electron', 'asar'));
        if (!asarInstalled || (nextLockHash && prevLockHash !== nextLockHash)) {
            execFileSync(npmBin, ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], {
                cwd: rootDir,
                windowsHide: true,
                shell: process.platform === 'win32',
                stdio: silent ? 'ignore' : 'inherit'
            });
        }

        if (fs.existsSync(path.join(rootDir, 'build.cjs'))) {
            execFileSync(process.execPath, [path.join(rootDir, 'build.cjs')], {
                cwd: rootDir,
                windowsHide: true,
                stdio: silent ? 'ignore' : 'inherit'
            });
        }

        let patchApplied = false;
        if (applyPatch) {
            const patchArgs = [path.join(rootDir, 'patcher.cjs')];
            if (restart) patchArgs.push('--restart');
            execFileSync(process.execPath, patchArgs, {
                cwd: rootDir,
                windowsHide: true,
                stdio: silent ? 'ignore' : 'inherit'
            });
            patchApplied = true;
        }
        return { updated: true, previousVer: currentVer, latestTag: releaseTag, patchApplied, viaGit: true };
    }

    if (!targetTag && !force && cmp <= 0) {
        log(`Already up to date (v${currentVer}, latest=${releaseTag}).`);
        return { updated: false, reason: 'up-to-date', currentVer, latestTag: releaseTag };
    }

    if (checkOnly) {
        log(`Update available: v${currentVer} -> ${releaseTag}`);
        return { updated: false, reason: 'update-available', currentVer, latestTag: releaseTag };
    }

    log(`Updating Antigravity RU: v${currentVer} -> ${releaseTag}...`);

    const stageDir = path.join(os.tmpdir(), `antigravity-ru-update-${process.pid}-${Date.now()}`);
    fs.mkdirSync(stageDir, { recursive: true });

    try {
        const releaseBase = `https://github.com/${REPO}/releases/download/${releaseTag}`;
        const sumsPath = path.join(stageDir, 'SHA256SUMS.txt');
        const bundlePath = path.join(stageDir, 'ru-localization.js');
        const archivePath = path.join(stageDir, 'source.tar.gz');
        const extractDir = path.join(stageDir, 'extracted');

        await downloadToFile(`${releaseBase}/SHA256SUMS.txt`, sumsPath, { timeoutMs: 15000 });
        await downloadToFile(`${releaseBase}/ru-localization.js`, bundlePath, { timeoutMs: 30000 });
        await downloadToFile(`https://github.com/${REPO}/archive/refs/tags/${releaseTag}.tar.gz`, archivePath, { timeoutMs: 30000 });

        const expectedHashes = parseSha256Sums(fs.readFileSync(sumsPath, 'utf8'));
        if (Object.keys(expectedHashes).length === 0) {
            throw new Error('SHA256SUMS.txt is empty or malformed — update aborted.');
        }

        extractTarGz(archivePath, extractDir);
        const topDirs = fs.readdirSync(extractDir, { withFileTypes: true }).filter((d) => d.isDirectory());
        if (topDirs.length === 0) {
            throw new Error('Could not locate extracted release directory.');
        }
        const sourceRoot = path.join(extractDir, topDirs[0].name);
        const stagedDist = path.join(sourceRoot, 'dist');
        fs.mkdirSync(stagedDist, { recursive: true });
        fs.copyFileSync(bundlePath, path.join(stagedDist, 'ru-localization.js'));

        // Verify SHA-256 BEFORE overwriting any local file
        const requiredFiles = [
            { key: 'ru-localization.js', filePath: path.join(stagedDist, 'ru-localization.js') },
            { key: 'patcher.cjs', filePath: path.join(sourceRoot, 'patcher.cjs') },
            { key: 'build.cjs', filePath: path.join(sourceRoot, 'build.cjs') },
            { key: 'launch.cjs', filePath: path.join(sourceRoot, 'launch.cjs') }
        ];
        if (expectedHashes['update.cjs'] && fs.existsSync(path.join(sourceRoot, 'update.cjs'))) {
            requiredFiles.push({ key: 'update.cjs', filePath: path.join(sourceRoot, 'update.cjs') });
        }

        for (const item of requiredFiles) {
            const expected = expectedHashes[item.key];
            if (!expected) {
                throw new Error(`Missing checksum for '${item.key}' in SHA256SUMS.txt — update aborted.`);
            }
            if (!fs.existsSync(item.filePath)) {
                throw new Error(`Missing file '${item.key}' in release archive.`);
            }
            const actual = sha256File(item.filePath);
            if (actual !== expected) {
                throw new Error(`SHA-256 MISMATCH for '${item.key}'! Expected ${expected}, got ${actual}`);
            }
        }
        log(`SHA-256 verified OK for ${requiredFiles.length} release files (${releaseTag}).`);

        const prevLockPath = path.join(rootDir, 'package-lock.json');
        const nextLockPath = path.join(sourceRoot, 'package-lock.json');
        const prevLockHash = fs.existsSync(prevLockPath) ? sha256File(prevLockPath) : '';
        const nextLockHash = fs.existsSync(nextLockPath) ? sha256File(nextLockPath) : '';

        copyReleaseTree(sourceRoot, rootDir);

        const asarInstalled = fs.existsSync(path.join(rootDir, 'node_modules', '@electron', 'asar'));
        if (!asarInstalled || (nextLockHash && prevLockHash !== nextLockHash)) {
            log('Syncing @electron/asar via npm ci --omit=dev --ignore-scripts...');
            const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
            execFileSync(npmBin, ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], {
                cwd: rootDir,
                windowsHide: true,
                shell: process.platform === 'win32',
                stdio: silent ? 'ignore' : 'inherit'
            });
        }

        let patchApplied = false;
        if (applyPatch) {
            const patchArgs = [path.join(rootDir, 'patcher.cjs')];
            if (restart) patchArgs.push('--restart');
            log(`Applying updated localization ${releaseTag}${restart ? ' (with auto-restart)' : ''}...`);
            execFileSync(process.execPath, patchArgs, {
                cwd: rootDir,
                windowsHide: true,
                stdio: silent ? 'ignore' : 'inherit'
            });
            patchApplied = true;
        }

        log(`Successfully updated to ${releaseTag}!`);
        return { updated: true, previousVer: currentVer, latestTag: releaseTag, patchApplied };
    } finally {
        if (fs.existsSync(stageDir)) {
            fs.rmSync(stageDir, { recursive: true, force: true });
        }
    }
}

async function main() {
    if (process.argv.includes('--help') || process.argv.includes('-h')) {
        console.log('Usage: node update.cjs [--check] [--tag vX.Y.Z] [--no-restart] [--force]');
        return;
    }
    const tagIdx = process.argv.indexOf('--tag');
    const targetTag = tagIdx >= 0 ? process.argv[tagIdx + 1] : '';
    const checkOnly = process.argv.includes('--check');
    const force = process.argv.includes('--force');
    const allowGit = process.argv.includes('--allow-git');
    const restart = !process.argv.includes('--no-restart');

    await checkAndUpdate({ targetTag, checkOnly, force, allowGit, restart, timeoutMs: 8000 });
}

if (require.main === module) {
    main().catch((err) => {
        console.error('[update] Error:', err.message);
        process.exit(1);
    });
}

module.exports = {
    compareSemVer,
    parseSha256Sums,
    isAllowedDownloadUrl,
    readLocalVersion,
    checkAndUpdate
};
