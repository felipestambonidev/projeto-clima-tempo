import Link from "next/link";

export default function NotFound() {
  return (
    <div className="glass mx-auto max-w-lg rounded-[2rem] p-8 text-center sm:p-10">
      <h1 className="font-display text-3xl font-semibold">Local não encontrado</h1>
      <p className="mt-3 text-white/80">
        O endereço não tem coordenadas válidas. Busque a cidade pelo nome na página inicial.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
      >
        Buscar uma cidade
      </Link>
    </div>
  );
}
