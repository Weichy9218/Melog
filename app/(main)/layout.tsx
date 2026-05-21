import { AppShell, TopNav } from "@/components/app-shell";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AppShell>
      <TopNav />
      {children}
    </AppShell>
  );
}
