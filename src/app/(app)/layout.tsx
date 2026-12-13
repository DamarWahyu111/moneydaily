import { AppShell } from "@/components/app-shell";
import { FinanceProvider } from "@/lib/finance-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <AppShell>{children}</AppShell>
    </FinanceProvider>
  );
}
