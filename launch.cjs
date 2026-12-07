#!/usr/bin/env node
'use strict';

/**
 * Smart 1-click launcher for Google AntiGravity:
 *   1. Quickly checks GitHub Releases (2.5s timeout, SHA256SUMS.txt verified) and auto-updates
 *      unless `--no-update` or `AG_NO_AUTO_UPDATE=1` is set (skipped in local `.git` dev checkouts).
 *   2. Ensures Russian localization is built and up to date (auto-repatches if AntiGravity updated).
 *   3. Launches (or restarts) AntiGravity detached and verifies the child process spawned.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const {
    resolveAppPaths,
    isAntigravityRunning,
    resolveLaunchCommand,
    launchAntigravityDetached,
    ensurePatched
} = require('./patcher.cjs');
const { checkAndUpdate } = require('./update.cjs');

async function main() {
    if (process.argv.includes('--help') || process.argv.includes('-h')) {
        console.log('Usage: node launch.cjs [--no-update] [--auto-update] [--restart]');
        return;
    }

    const paths = resolveAppPaths();
    const disableAutoUpdate = process.argv.includes('--no-update') || process.env.AG_NO_AUTO_UPDATE === '1';
    const forceAutoUpdate = process.argv.includes('--auto-update');
    let updatedSelf = false;
    let alreadyRelaunched = false;

    if (!disableAutoUpdate) {
        try {
            const res = await checkAndUpdate({
                timeoutMs: 2500,
                restart: false,
                applyPatch: false,
                force: forceAutoUpdate
            });
            if (res && res.updated) {
                updatedSelf = true;
                const wasRunning = isAntigravityRunning(paths.appBundle);
                const patchArgs = [path.join(__dirname, 'patcher.cjs')];
                if (wasRunning) patchArgs.push('--restart');
                execFileSync(process.execPath, patchArgs, {
                    cwd: __dirname,
                    windowsHide: true,
                    stdio: 'inherit'
                });
                alreadyRelaunched = wasRunning;
            }
        } catch (err) {
            // Never block launching AntiGravity if offline or GitHub is unreachable
            console.error('[launch] Auto-update check skipped:', err.message);
        }
    }

    if (!updatedSelf) {
        try {
            const res = await ensurePatched(paths);
            if (res && res.action === 'skipped-running' && process.argv.includes('--restart')) {
                execFileSync(process.execPath, [path.join(__dirname, 'patcher.cjs'), '--restart'], {
                    cwd: __dirname,
                    windowsHide: true,
                    stdio: 'inherit'
                });
                alreadyRelaunched = true;
            }
        } catch (err) {
            console.error('[launch] Warning: ensurePatched failed:', err.message);
        }
    }

    if (alreadyRelaunched) {
        return;
    }

    const cmd = await launchAntigravityDetached(paths.appBundle);
    console.log(`[launch] Started AntiGravity (${cmd})`);
}

if (require.main === module) {
    main().catch((err) => {
        console.error('[launch] Error:', err.message);
        process.exit(1);
    });
}

module.exports = { resolveLaunchCommand };
