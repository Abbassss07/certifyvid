"use client";

export default function CookieSettingsButton() {
  function reset() {
    try {
      localStorage.removeItem("certifyvid:cookie-choice");
    } catch {
      // Private mode, ignore.
    }
    window.dispatchEvent(new Event("certifyvid:cookie-reset"));
  }

  return (
    <button type="button" onClick={reset} className="inline-flex min-h-11 items-center hover:text-marker">
      Cookie notice
    </button>
  );
}
