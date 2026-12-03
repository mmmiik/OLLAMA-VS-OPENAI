import { TheMachineTimes } from "@/components/times/the-machine-times"

export default function Page() {
  return (
    <main className="relative min-h-screen w-full px-0 sm:px-6 sm:py-8 lg:py-10">
      {/* Fondo: vídeo de páginas de libro, desenfocado, fijo y suavizado */}
      <video
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
        className="pointer-events-none fixed inset-0 h-screen w-screen scale-105 object-cover blur-[5px] brightness-95 contrast-[0.8] saturate-[0.6]"
      >
        <source src="/video/fondo.webm" type="video/webm" />
        <source src="/video/fondo.mp4" type="video/mp4" />
      </video>
      {/* Velo cálido del tono del papel: menos contraste entre fondo y periódico */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[#d9d2c3]/55"
      />

      {/* El periódico: único bloque de la página, por encima del vídeo */}
      <div className="relative mx-auto w-full max-w-[1268px]">
        {/* Hojas de debajo, un poco desplazadas, que asoman por los bordes */}
        <div
          aria-hidden
          className="absolute inset-0 hidden translate-x-[9px] translate-y-[11px] rotate-[0.45deg] rounded-[3px] paper-under sm:block"
        />
        <div
          aria-hidden
          className="absolute inset-0 hidden -translate-x-[6px] translate-y-[6px] -rotate-[0.3deg] rounded-[3px] paper-under sm:block"
        />
        <div className="relative min-h-screen rounded-[2px] px-4 py-5 paper-sheet sm:min-h-0 sm:px-8 sm:py-7 lg:px-12">
          <TheMachineTimes />
        </div>
      </div>
    </main>
  )
}
