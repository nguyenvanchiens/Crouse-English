/** Copies a text; the windows of some apps refuse it to a page but still copy what is marked on it. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const button = document.activeElement;
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.className = "fixed top-0 opacity-0";
    document.body.append(box);
    box.select();
    const copied = document.execCommand("copy");
    box.remove();
    if (button instanceof HTMLElement) button.focus();
    return copied;
  }
}
