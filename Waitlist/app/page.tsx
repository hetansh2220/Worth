"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { toast } from "@/components/ui/toast";

const creatorImages = [
  "https://pbs.twimg.com/profile_images/2075257710715781123/74AtQPd6_400x400.jpg",
  "https://pbs.twimg.com/profile_images/1984256809427955712/H9T9bSeV_400x400.jpg",
  "https://pbs.twimg.com/profile_images/1773988714462461952/woSArAj4_400x400.jpg",
  "https://pbs.twimg.com/profile_images/1744808919518822400/tYvudcDg_400x400.jpg",
  "https://pbs.twimg.com/profile_images/1984019963955527680/EHTsBrCQ_400x400.jpg",
  "https://pbs.twimg.com/profile_images/1975912876243095552/YlVLO4Oz_400x400.jpg",
  "https://pbs.twimg.com/profile_images/2063909240755159040/tDvFMTN-_400x400.jpg",
];

const heroTiles = [
  {
    image: creatorImages[0],
    className: "hidden -translate-y-[18%] -rotate-3 sm:block",
  },
  { image: creatorImages[1], className: "-translate-y-[10%] -rotate-2" },
  { image: creatorImages[2], className: "-translate-y-[4%] -rotate-1" },
  { image: creatorImages[3], className: "translate-y-0" },
  { image: creatorImages[4], className: "-translate-y-[4%] rotate-1" },
  { image: creatorImages[5], className: "-translate-y-[10%] rotate-2" },
  {
    image: creatorImages[6],
    className: "hidden -translate-y-[18%] rotate-3 sm:block",
  },
];

function HeroCreatorTile({
  image,
  className = "",
}: {
  image: string;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-square w-full min-w-0 overflow-hidden rounded-[16px] bg-[#0D0D0F] sm:rounded-[24px] lg:rounded-[30px] ${className}`}
      style={{
        backgroundImage: `url(${image})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
      aria-hidden="true"
    />
  );
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !result.success) {
        if (response.status === 409) {
          toast.add({
            title: "Already registered",
            description: result.message,
            type: "info",
          });
          return;
        }

        throw new Error(result.message || "Something went wrong");
      }

      toast.add({
        title: "You're on the list",
        description: "We'll let you know when Worth is ready.",
        type: "success",
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#050505] text-[#F5F7FA]">
      <nav className="relative z-30 flex h-16 items-center justify-between px-4 sm:h-[72px] sm:px-8 lg:px-14">
        <Image
          src="/brand/logo.png"
          alt="Worth"
          width={56}
          height={56}
          priority
          className="h-11 w-11 object-contain sm:h-14 sm:w-14"
        />
        <a
          href="https://x.com/yourworth_fun"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Worth on X"
          className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-[#2A2D34] text-[#F5F7FA] transition-colors hover:border-primary hover:text-primary sm:h-11 sm:w-11 sm:rounded-[14px]"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-4 w-4 fill-current"
          >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.657l-5.214-6.817-5.965 6.817H1.68l7.73-8.835L1.254 2.25h6.826l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
          </svg>
        </a>
      </nav>

      <section className="relative min-h-[calc(100svh-64px)] overflow-hidden bg-[#050505] sm:min-h-[calc(100svh-72px)]">
        <div className="relative z-20 mx-auto flex min-h-[calc(100svh-64px)] max-w-[1320px] flex-col items-center justify-center px-4 pb-8 pt-6 text-center sm:min-h-[calc(100svh-72px)] sm:justify-start sm:px-8 sm:pb-[250px] sm:pt-16 md:pb-[280px] lg:pb-[305px] lg:pt-20">
          <h1 className="max-w-4xl text-[60px] font-semibold leading-[0.96] tracking-normal text-[#F5F7FA] sm:text-6xl md:text-7xl lg:text-8xl">
            What&apos;s your
            <br />
            <span className="text-primary">time worth?</span>
          </h1>
          <p className="mt-5 max-w-[320px] text-sm leading-6 text-[#8E939E] sm:mt-7 sm:max-w-lg sm:text-base">
            Join the waitlist and be first to put a value on your time and
            access.
          </p>

          <form
            onSubmit={handleSubmit}
            className="
    mt-7
    flex
    w-full
    max-w-[500px]
    flex-col
    gap-3

    sm:mt-8
    sm:h-[52px]
    sm:flex-row
    sm:gap-0
    sm:overflow-hidden
    sm:rounded-[14px]
    sm:border
    sm:border-[#2A2F38]
    sm:bg-[#111214]/90
    sm:p-1
    sm:backdrop-blur
  "
          >
            <input
              type="email"
              required
              disabled={isSubmitting}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrorMessage("");
              }}
              placeholder="Enter your email..."
              className="
      h-12
      w-full
      min-w-0
      shrink-0
      rounded-[16px]
      border
      border-[#252932]
      bg-[#111214]
      px-4
      text-base
      font-medium
      text-[#F5F7FA]
      outline-none
      placeholder:text-[#747985]

      sm:h-auto
      sm:flex-1
      sm:shrink
      sm:rounded-[12px]
      sm:rounded-r-none
      sm:border-transparent
      sm:bg-transparent
      sm:px-5
      sm:text-sm
    "
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className={`
      min-h-[46px]
      w-full
      cursor-pointer
      rounded-[16px]
      border
      border-primary-500
      bg-primary
      px-5
      text-[15px]
      font-medium
      text-black
      transition-colors
      hover:bg-primary-600

      sm:min-h-0
      sm:w-[150px]
      sm:rounded-[12px]
      sm:rounded-l-[8px]
      sm:text-sm
      ${isSubmitting ? "cursor-wait opacity-70" : ""}
    `}
            >
              {isSubmitting ? "Joining..." : "Join Waitlist"}
            </button>
          </form>
          {errorMessage ? (
            <p className="mt-3 text-sm text-red-400" role="alert">
              {errorMessage}
            </p>
          ) : null}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10 hidden sm:block lg:bottom-9">
          <div className="mx-auto grid max-w-[1940px] grid-cols-5 items-end gap-2 px-2 sm:grid-cols-7 sm:gap-3 sm:px-3 lg:gap-4">
            {heroTiles.map((tile) => (
              <HeroCreatorTile
                key={tile.image}
                image={tile.image}
                className={tile.className}
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
