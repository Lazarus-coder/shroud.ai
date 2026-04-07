import { BrandMark } from "@/components/layout/brand-mark";
import { UserMenu } from "@/components/layout/user-menu";
import { requireSession } from "@/lib/auth/session";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireSession();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-4 py-4 lg:px-8 lg:py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border/70 bg-background/85 px-5 py-4 shadow-sm backdrop-blur">
        <BrandMark href="/projects" />
        <UserMenu name={session.user.name ?? session.user.email ?? "Writer"} />
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}
