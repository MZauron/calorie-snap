// Start: once, after the first sign-in. No bottom bar until the person is set up.
export default function StartLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-10 pt-10">{children}</main>;
}
