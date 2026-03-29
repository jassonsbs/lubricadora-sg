import Image from "next/image";

import { HomeActionCards } from "@/components/home/home-action-cards";

import packageJson from "../../package.json";

export default function Home() {
  const year = new Date().getFullYear();
  const version = packageJson.version;

  return (
    <div className="flex min-h-dvh flex-col bg-white text-brand-inkStrong antialiased">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-16 pt-20 sm:px-8 sm:pb-24 sm:pt-24">
        <div className="text-center">
          <h1 className="sr-only">Lubricadora San Gabriel</h1>
          <div className="flex flex-col items-center gap-0">
            <div className="w-full max-w-[17rem] sm:max-w-[19rem]">
              <Image
                src="/brand/logo-home.png"
                alt=""
                width={666}
                height={376}
                priority
                sizes="(max-width: 640px) 272px, 304px"
                className="h-auto w-full object-contain object-bottom"
              />
            </div>
            <p className="-mt-1.5 mx-auto max-w-sm text-base font-medium leading-snug text-brand-ink sm:-mt-2 sm:text-lg sm:leading-relaxed">
              Panel, inventario y clientes.
            </p>
          </div>
        </div>

        <section className="mt-12 w-full">
          <HomeActionCards />
        </section>
      </main>

      <footer className="border-t border-slate-100 py-6 text-center">
        <p className="text-[11px] text-brand-inkSubtle">
          © {year} Lubricadora San Gabriel · v{version}
        </p>
      </footer>
    </div>
  );
}
