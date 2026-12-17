export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Carregando os alagamentos">
      <div className="glass shimmer h-24 rounded-3xl" />
      <div className="glass shimmer h-40 rounded-3xl" />
      <div className="glass shimmer h-96 rounded-3xl" />
    </div>
  );
}
