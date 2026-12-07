#!/usr/bin/env node
'use strict';

/**
 * Smart 1-click launcher for Google AntiGravity:
 *   1. Ensures Russian localization is built and up to date (auto-repatches if AntiGravity updated).
 *   2. Launches AntiGravity detached and verifies the child process actually spawned before exiting.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { resolveAppPaths, ensurePatched } = require('./patcher.cjs');

function resolveLaunchCommand(appBundle) {
    if (process.platform === 'darwin') {
        if (!fs.existsSync(appBundle)) {
            throw new Error(`AntiGravity app bundle not found: ${appBundle}`);
        }
        return { cmd: 'open', args: ['-a', appBundle] };
    }

    if (process.platform === 'win32') {
        const exe = path.join(appBundle, 'Antigravity.exe');
        if (!fs.existsSync(exe)) {
            throw new Error(`AntiGravity.exe not found: ${exe}`);
        }
        return { cmd: exe, args: [] };
    }

    const candidates = [
        path.join(appBundle, 'antigravity'),
        path.join(appBundle, 'Antigravity'),
        path.join(appBundle, 'antigravity-ide')
    ];
    const bin = candidates.find((p) => fs.existsSync(p));
    if (!bin) {
        throw new Error(`AntiGravity binary not found in: ${appBundle}`);
    }
    return { cmd: bin, args: [] };
}

function spawnDetachedChecked(cmd, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(cmd, args, {
            detached: true,
            stdio: 'ignore',
            windowsHide: false
        });
        child.once('error', (err) => reject(err));
        child.once('spawn', () => {
            child.unref();
            resolve();
        });
    });
}

async function main() {
    const paths = resolveAppPaths();
    try {
        await ensurePatched(paths);
    } catch (err) {
        // Don't block launching AntiGravity if patching fails — report clearly and still launch
        console.error('[launch] Warning: ensurePatched failed:', err.message);
    }

    const { cmd, args } = resolveLaunchCommand(paths.appBundle);
    await spawnDetachedChecked(cmd, args);
    console.log(`[launch] Started AntiGravity (${cmd})`);
}

if (require.main === module) {
    main().catch((err) => {
        console.error('[launch] Error:', err.message);
        process.exit(1);
    });
}

module.exports = { resolveLaunchCommand };
