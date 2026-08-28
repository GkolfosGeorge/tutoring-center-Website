import Link from "next/link";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  imageUrl: string | null;
  publishedAt: Date | null;
};

export default function EduShots({ posts }: { posts: Post[] }) {
  return (
    <section className="py-24 bg-navy-950/[0.03]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-12">
          <h2 className="font-display text-4xl font-bold text-navy-900 mb-4">Edu Shots</h2>
          <p className="text-navy-900/60 max-w-xl mx-auto">
            Σύντομα εκπαιδευτικά κείμενα για να μαθαίνεις κάτι νέο κάθε μέρα.
          </p>
        </ScrollReveal>

        {posts.length === 0 ? (
          <p className="text-center text-navy-900/40">Σύντομα θα βρείτε εδώ νέα κείμενα!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {posts.map((post, i) => (
              <ScrollReveal key={post.id} delay={i * 0.1}>
                <Link href={`/blog/${post.slug}`}>
                  <div className="bg-white rounded-2xl overflow-hidden border border-navy-900/10 h-full group hover:shadow-md transition-shadow">
                    <div className="relative w-full aspect-video bg-navy-900/5">
                      {post.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- admin-entered arbitrary URL, no next.config allowlist needed
                        <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                      ) : null}
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-2 text-navy-900/40 text-xs mb-3">
                        <Icons.calendar className="w-3.5 h-3.5" strokeWidth={STROKE_WIDTH} />
                        {post.publishedAt ? formatDate(post.publishedAt) : ""}
                      </div>
                      <h3 className="font-semibold text-navy-900 group-hover:text-gold-600 transition-colors mb-2">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="text-navy-900/60 text-sm line-clamp-3">{post.excerpt}</p>
                      )}
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        )}

        <div className="text-center">
          <Link href="/blog">
            <Button variant="outline">
              Όλα τα Edu Shots
              <Icons.arrowRight className="ml-2 w-4 h-4" strokeWidth={STROKE_WIDTH} />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
