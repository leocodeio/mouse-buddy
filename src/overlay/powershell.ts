import { spawn, ChildProcess } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

let psProcess: ChildProcess | null = null;
let cmdId = 0;
const CMD_DIR = path.join(os.tmpdir(), "mb-cmd");
const CMD_FILE = path.join(CMD_DIR, "cmd.json");
const CURSOR_DIR = path.join(os.tmpdir(), "mb-cursor");
const CURSOR_FILE = path.join(CURSOR_DIR, "pos.json");

function send(cmd: Record<string, unknown>): void {
  try {
    if (!fs.existsSync(CMD_DIR)) fs.mkdirSync(CMD_DIR, { recursive: true });
    fs.writeFileSync(CMD_FILE, JSON.stringify({ ...cmd, id: ++cmdId }), "utf-8");
  } catch {}
}

function generateHostScript(): string {
  return `
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

$form = New-Object System.Windows.Forms.Form
$form.Text = "mb-host"
$form.FormBorderStyle = "None"
$form.ShowInTaskbar = $false
$form.TopMost = $true
$form.StartPosition = "Manual"
$form.Width = 1; $form.Height = 1
$form.Location = New-Object System.Drawing.Point(-9999, -9999)
$form.BackColor = "#1e1e2e"
$form.ShowIcon = $false
$form.Cursor = "Arrow"

$label = New-Object System.Windows.Forms.Label
$label.Text = "  \u25cf Improve Grammar"
$label.ForeColor = "#cdd6f4"
$label.Font = New-Object System.Drawing.Font("Segoe UI", 12)
$label.AutoSize = $false
$label.Width = 1; $label.Height = 1
$label.TextAlign = "MiddleLeft"
$label.BackColor = "#1e1e2e"

$form.Add_Shown({ $form.Hide() | Out-Null })

# Cursor dot — bright yellow circle that always follows cursor
$dotForm = New-Object System.Windows.Forms.Form
$dotForm.Text = "mb-dot"
$dotForm.FormBorderStyle = "None"
$dotForm.ShowInTaskbar = $false
$dotForm.TopMost = $true
$dotForm.StartPosition = "Manual"
$dotForm.Width = 60; $dotForm.Height = 60
$dotForm.BackColor = "#FFD700"
$dotForm.ShowIcon = $false
$dotForm.Cursor = "Arrow"

$dotLabel = New-Object System.Windows.Forms.Label
$dotLabel.Text = "MB"
$dotLabel.ForeColor = "#000000"
$dotLabel.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$dotLabel.AutoSize = $false
$dotLabel.Width = 60; $dotLabel.Height = 60
$dotLabel.TextAlign = "MiddleCenter"
$dotLabel.BackColor = [System.Drawing.Color]::Transparent
$dotForm.Controls.Add($dotLabel)

# Position immediately at cursor (offset so it's visible next to pointer)
$pos = [System.Windows.Forms.Cursor]::Position
$dotForm.Location = New-Object System.Drawing.Point(($pos.X + 20), ($pos.Y + 20))
$dotForm.Show()

# Virtual Desktop Manager via COM (no C# compilation needed)
$vdmType = [Type]::GetTypeFromCLSID("aa509086-5ca9-4c25-8d04-d82879fb3f1b")
$vdm = [Activator]::CreateInstance($vdmType)
# GetForegroundWindow helper — one-time Add-Type (single P/Invoke, lightweight)
$fgHelper = Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();' -Name "U32" -Namespace "U32" -PassThru
$keyState = Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);' -Name "KeyState" -Namespace "KeyState" -PassThru

function FollowToCurrentDesktop($hwnd) {
  try {
    # Check if already on current desktop
    $onCurrent = $false
    $vdm.IsWindowOnCurrentVirtualDesktop($hwnd, [ref] $onCurrent)
    if ($onCurrent) { return }

    # Create a temp window to get current desktop ID
    $tempForm = New-Object System.Windows.Forms.Form
    $tempForm.Width = 0; $tempForm.Height = 0
    $tempForm.ShowInTaskbar = $false
    $tempForm.FormBorderStyle = "None"
    $tempForm.Show()
    $tempForm.Hide()

    $currentDesktop = [Guid]::Empty
    $vdm.GetWindowDesktopId($tempForm.Handle, [ref] $currentDesktop)
    $tempForm.Close()

    # Move our window to current desktop
    $vdm.MoveWindowToDesktop($hwnd, [ref] $currentDesktop)
  } catch { }
}

FollowToCurrentDesktop $dotForm.Handle

$hotkeyTriggered = $false

$cmdFile = "${CMD_FILE}".Replace("\\", "\\\\")

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 80
$timer.Add_Tick({
  # Global hotkey: Ctrl+Alt+M → bring dot to current desktop
  $ctrlDown = [KeyState.KeyState]::GetAsyncKeyState(0x11) -band 0x8000
  $altDown = [KeyState.KeyState]::GetAsyncKeyState(0x12) -band 0x8000
  $mDown = [KeyState.KeyState]::GetAsyncKeyState(0x4D) -band 0x8000
  if ($ctrlDown -and $altDown -and $mDown) {
    if (-not $hotkeyTriggered) {
      $hotkeyTriggered = $true
      $fgHwnd = $fgHelper::GetForegroundWindow()
      if ($fgHwnd -ne 0) {
        $targetDesktop = [Guid]::Empty
        $null = $vdm.GetWindowDesktopId($fgHwnd, [ref] $targetDesktop)
        $null = $vdm.MoveWindowToDesktop($dotForm.Handle, [ref] $targetDesktop)
        $null = $vdm.MoveWindowToDesktop($form.Handle, [ref] $targetDesktop)
      }
    }
  } else { $hotkeyTriggered = $false }

  if (Test-Path $cmdFile) {
    try {
      $json = Get-Content $cmdFile -Raw -ErrorAction Stop
      Remove-Item $cmdFile -Force -ErrorAction SilentlyContinue
      $c = $json | ConvertFrom-Json
      switch ($c.action) {
        "show" {
          $dotForm.Hide()
          $form.Width = [int]$c.w; $form.Height = [int]$c.h
          $label.Width = [int]$c.w; $label.Height = [int]$c.h
          if (($c.x - 0) -gt 0) { $form.Location = New-Object Drawing.Point([int]$c.x, [int]$c.y) }
          if ($form.Controls.Count -eq 0) { $form.Controls.Add($label) }
          $form.Show(); $form.TopMost = $true; $form.Activate() | Out-Null
            FollowToCurrentDesktop $form.Handle
        }
        "hide" { $dotForm.Show(); $form.Hide() }
        "move" { if ($form.Visible) { $form.Location = New-Object Drawing.Point([int]$c.x, [int]$c.y) } }
        "text" { $label.Text = $c.value }
        "bring" {
          try {
            $fgHwnd = $fgHelper::GetForegroundWindow()
            if ($fgHwnd -ne 0) {
              $targetDesktop = [Guid]::Empty
              $null = $vdm.GetWindowDesktopId($fgHwnd, [ref] $targetDesktop)
              $null = $vdm.MoveWindowToDesktop($dotForm.Handle, [ref] $targetDesktop)
              $null = $vdm.MoveWindowToDesktop($form.Handle, [ref] $targetDesktop)
            }
          } catch { }
        }
        "quit" { $timer.Stop(); $posTimer.Stop(); $dotForm.Close(); $form.Close() }
      }
    } catch {}
  }
})
$timer.Start()

# Cursor position tracker
$cursorFile = "${CURSOR_FILE}".Replace("\\", "\\\\")
$posTimer = New-Object System.Windows.Forms.Timer
$posTimer.Interval = 50
$posTimer.Add_Tick({
  $pos = [System.Windows.Forms.Cursor]::Position
  $dotForm.Location = New-Object System.Drawing.Point(($pos.X + 10), ($pos.Y + 10))
  @{x=$pos.X; y=$pos.Y} | ConvertTo-Json | Set-Content $cursorFile
  FollowToCurrentDesktop $dotForm.Handle
})
$posTimer.Start()

[System.Windows.Forms.Application]::Run($form)
`.trim();
}

export async function startHost(): Promise<void> {
  if (psProcess) return;
  // Ensure cmd dir exists
  try { fs.mkdirSync(CMD_DIR, { recursive: true }); } catch {}
  try { fs.mkdirSync(CURSOR_DIR, { recursive: true }); } catch {}
  // Remove stale cmd file
  try { fs.unlinkSync(CMD_FILE); } catch {}

  const script = generateHostScript();
  psProcess = spawn("powershell", [
    "-NoProfile", "-ExecutionPolicy", "Bypass",
    "-Command", script,
  ], {
    stdio: ["ignore", "ignore", "pipe"],
    windowsHide: true,
  });
  psProcess.on("exit", () => { psProcess = null; });
  psProcess.on("error", () => { psProcess = null; });
  // Give it time to start the timer
  await new Promise((r) => setTimeout(r, 500));
}

export function showOverlay(x: number, y: number, w = 240, h = 50): void {
  send({ action: "show", x: Math.max(0, x), y: Math.max(0, y), w, h });
}

export function hideOverlay(): void {
  send({ action: "hide" });
}

export function moveOverlay(x: number, y: number): void {
  send({ action: "move", x: Math.max(0, x), y: Math.max(0, y) });
}

export function updateOverlayText(text: string): void {
  send({ action: "text", value: text });
}

export function stopHost(): void {
  send({ action: "quit" });
  setTimeout(() => { try { psProcess?.kill(); } catch {} }, 300);
  psProcess = null;
  // Cleanup cmd dir
  try { fs.unlinkSync(CMD_FILE); } catch {}
  try { fs.rmdirSync(CMD_DIR); } catch {}
  // Cleanup cursor dir
  try { fs.unlinkSync(CURSOR_FILE); } catch {}
  try { fs.rmdirSync(CURSOR_DIR); } catch {}
}

export function getCursorPosition(): { x: number; y: number } | null {
  try {
    if (fs.existsSync(CURSOR_FILE)) {
      return JSON.parse(fs.readFileSync(CURSOR_FILE, "utf-8"));
    }
  } catch {}
  return null;
}

/**
 * Bring the cursor dot to the current virtual desktop.
 * Uses GetForegroundWindow + IVirtualDesktopManager to move the dot.
 */
export function bringToCurrentDesktop(): void {
  send({ action: "bring" });
  console.log("[Overlay] Bring dot to current desktop");
}

export async function testOverlay(): Promise<void> {
  await startHost();
  console.log("Host started. Showing overlay at (500,300) for 5s...");
  showOverlay(500, 300);
  await new Promise((r) => setTimeout(r, 5000));
  hideOverlay();
  stopHost();
  console.log("Done.");
}
