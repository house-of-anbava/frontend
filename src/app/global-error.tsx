"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="text-center">
            <h1 className="text-xl font-semibold">Application error</h1>
            <p className="mt-2 text-gray-500">A critical error occurred.</p>
            <button
              onClick={reset}
              className="mt-4 rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Reload page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
