export default function Loading() {
  return (
    <div className="space-y-4 sm:space-y-5" aria-busy="true" aria-label="Carregando previsão">
      <div className="glass shimmer h-[3.75rem] rounded-full sm:max-w-xl" />
      <div className="glass shimmer h-72 rounded-[2rem]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-12">
        <div className="glass shimmer col-span-2 h-44 rounded-[1.75rem] lg:col-span-5" />
        <div className="glass shimmer h-44 rounded-[1.75rem] lg:col-span-3" />
        <div className="glass shimmer h-44 rounded-[1.75rem] lg:col-span-4" />
      </div>
      <div className="glass shimmer h-64 rounded-[2rem]" />
    </div>
  );
}
