export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="pt-32 pb-24 px-4 max-w-3xl mx-auto text-center">
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-3">{title}</h1>
      <p className="text-navy-900/50">Το περιεχόμενο αυτής της σελίδας θα προστεθεί σύντομα.</p>
    </div>
  );
}
