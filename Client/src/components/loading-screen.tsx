import Image from "next/image";

export function LoadingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background text-foreground" role="status" aria-label={label}>
      <Image src="/logo.png" alt="Worth" width={72} height={72} priority className="size-16 animate-spin object-contain" />
    </main>
  );
}
