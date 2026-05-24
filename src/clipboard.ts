import clipboardy from "clipboardy";
import notifier from "node-notifier";

export function copyToClipboard(text: string): void {
  clipboardy.writeSync(text);
}

export function notifySuccess(): void {
  notifier.notify({
    title: "Mouse Buddy",
    message: "Grammar improved! Press Ctrl+V to paste.",
    sound: true,
    timeout: 5,
  });
}

export function notifyError(message: string): void {
  notifier.notify({
    title: "Mouse Buddy — Error",
    message,
    sound: true,
    timeout: 10,
  });
}

export function notifyInfo(title: string, message: string): void {
  notifier.notify({
    title: `Mouse Buddy — ${title}`,
    message,
    timeout: 5,
  });
}
