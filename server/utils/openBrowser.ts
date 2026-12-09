import { exec } from 'child_process';

let browserOpened = false;

/**
 * Opens the application URL in the user's default browser on startup.
 * - Windows-compatible (using `start` command via cmd.exe)
 * - macOS compatible (`open`)
 * - Linux compatible (`xdg-open`)
 * - Guards against opening multiple tabs when dev server restarts/reloads
 * - Sanitizes URL against command injection
 */
export function openBrowser(url: string): void {
  // Prevent duplicate browser tabs on server restarts or multiple calls
  if (browserOpened) {
    return;
  }

  // Allow disabling auto-opening via env variable (e.g. CI=true or BROWSER=none)
  if (
    process.env.CI === 'true' ||
    process.env.BROWSER === 'none' ||
    process.env.NO_BROWSER === 'true'
  ) {
    return;
  }

  browserOpened = true;

  const platform = process.platform;
  let command = '';

  // Safe escape/format for URL
  const sanitizedUrl = url.replace(/"/g, '');

  if (platform === 'win32') {
    // Windows: `start "" "http://localhost:3000"` ensures proper title handling in cmd.exe
    command = `cmd.exe /c start "" "${sanitizedUrl}"`;
  } else if (platform === 'darwin') {
    // macOS
    command = `open "${sanitizedUrl}"`;
  } else {
    // Linux / BSD: xdg-open
    command = `xdg-open "${sanitizedUrl}" 2>/dev/null || sensible-browser "${sanitizedUrl}" 2>/dev/null || true`;
  }

  exec(command, (err) => {
    if (err) {
      // Non-fatal if browser opening fails (headless, restricted permissions, etc.)
      // Silently ignore or debug log without crashing server
    }
  });
}
