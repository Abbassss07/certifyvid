export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-busy="true">
      <h1 className="font-display text-3xl font-extrabold">Loading</h1>
      <p className="mt-4 leading-relaxed text-ink-soft">
        One moment, this page is on its way.
      </p>
    </div>
  );
}
