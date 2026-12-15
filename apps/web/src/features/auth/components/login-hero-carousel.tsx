import { ChevronLeft, ChevronRight, Heart, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import familyImage from "@/assets/illustrations/login/lambkin-family.png";
import loveImage from "@/assets/illustrations/login/lambkin-love.png";
import welcomeImage from "@/assets/illustrations/login/lambkin-welcome.png";

const slides = [
  {
    id: "welcome",
    image: welcomeImage,
    eyebrow: "Bem-vindo ao Lambkin",
    title: "Mais perto daquilo que",
    highlight: "realmente importa.",
    description:
      "Compartilhe momentos, participe das atividades e acompanhe sua comunidade em um ambiente feito para vocês.",
  },
  {
    id: "family",
    image: familyImage,
    eyebrow: "Feito para a comunidade",
    title: "Momentos que aproximam",
    highlight: "quem faz parte da sua história.",
    description:
      "Um espaço acolhedor para acompanhar sua congregação, sua família e tudo aquilo que vocês compartilham.",
  },
  {
    id: "love",
    image: loveImage,
    eyebrow: "Conexões que importam",
    title: "Participe e esteja",
    highlight: "mais perto de quem importa.",
    description:
      "Quizzes, recitativos, publicações e momentos especiais reunidos em um único lugar.",
  },
];

const SLIDE_DURATION = 6000;

export function LoginHeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentSlide((current) => (current + 1) % slides.length);
    }, SLIDE_DURATION);

    return () => window.clearInterval(interval);
  }, []);

  const slide = slides[currentSlide];

  function previousSlide() {
    setCurrentSlide((current) => (current - 1 + slides.length) % slides.length);
  }

  function nextSlide() {
    setCurrentSlide((current) => (current + 1) % slides.length);
  }

  return (
    <section className="relative hidden min-h-screen p-4 lg:block">
      <div className="relative flex h-full min-h-[calc(100vh-2rem)] overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-50 via-brand-200 to-brand-300">
        {/* Formas orgânicas inspiradas em lã/nuvens */}
        <div className="pointer-events-none absolute -left-24 -top-28 size-80 rounded-full bg-surface/35" />
        <div className="pointer-events-none absolute left-28 -top-20 size-56 rounded-full bg-surface/20" />

        <div className="pointer-events-none absolute -right-24 top-44 size-72 rounded-full bg-surface/25" />

        <div className="pointer-events-none absolute -bottom-36 -left-24 size-96 rounded-full bg-surface/25" />
        <div className="pointer-events-none absolute -bottom-28 right-4 size-72 rounded-full bg-surface/20" />

        <div className="absolute right-10 top-8 z-20 hidden items-center gap-2 text-xs font-medium text-primary/65 xl:flex">
          <span>Conexão</span>
          <span>•</span>
          <span>Edificação</span>
          <span>•</span>
          <span>Comunidade</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{
              opacity: 0,
              y: 10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -8,
            }}
            transition={{
              duration: 0.45,
              ease: "easeOut",
            }}
            className="relative z-10 flex h-full w-full flex-col items-center justify-center px-10 pb-24 pt-16"
          >
            <div className="relative mb-3 flex h-[35vh] max-h-[350px] min-h-[260px] w-full items-center justify-center">
              <div className="absolute bottom-4 h-10 w-64 rounded-full bg-brand-500/10 blur-xl" />

              <motion.img
                src={slide.image}
                alt=""
                initial={{
                  opacity: 0,
                  scale: 0.96,
                  y: 8,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.55,
                  ease: "easeOut",
                }}
                className="relative z-10 h-full max-h-[340px] w-full max-w-[410px] object-contain"
              />

              <Sparkles className="absolute left-[17%] top-[30%] size-5 text-primary/40" />
              <Heart className="absolute right-[17%] top-[43%] size-5 fill-primary/10 text-primary/40" />
            </div>

            <div className="max-w-xl text-center">
              <p className="mb-3 text-sm font-medium text-primary/70">
                {slide.eyebrow}
              </p>

              <h2 className="text-3xl font-semibold leading-[1.08] tracking-tight text-foreground xl:text-4xl">
                {slide.title}
                <br />
                <span className="text-primary">{slide.highlight}</span>
              </h2>

              <p className="mx-auto mt-5 max-w-md text-[15px] leading-6 text-muted-foreground">
                {slide.description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="absolute bottom-8 left-9 z-20 hidden text-[11px] font-medium uppercase leading-4 tracking-wide text-primary/55 xl:block">
          <div className="mb-2 h-0.5 w-7 bg-primary/50" />
          <p>Fé</p>
          <p>Família</p>
          <p>Amor</p>
          <p>Sempre</p>
        </div>

        <div className="absolute bottom-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {slides.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ir para slide ${index + 1}`}
              onClick={() => setCurrentSlide(index)}
              className={`rounded-full transition-all duration-300 ${
                index === currentSlide
                  ? "size-2.5 bg-primary"
                  : "size-2 bg-surface/60 hover:bg-surface"
              }`}
            />
          ))}
        </div>

        <div className="absolute bottom-7 right-8 z-20 flex gap-2">
          <button
            type="button"
            onClick={previousSlide}
            aria-label="Slide anterior"
            className="flex size-10 items-center justify-center rounded-full bg-surface/45 text-primary backdrop-blur-sm transition-all duration-200 hover:bg-surface/75"
          >
            <ChevronLeft className="size-5" />
          </button>

          <button
            type="button"
            onClick={nextSlide}
            aria-label="Próximo slide"
            className="flex size-10 items-center justify-center rounded-full bg-surface/65 text-primary backdrop-blur-sm transition-all duration-200 hover:bg-surface"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
