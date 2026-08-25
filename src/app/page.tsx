import HeroSection from "@/components/home/HeroSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import SpacesSection from "@/components/home/SpacesSection";
import SuccessPreview from "@/components/home/SuccessPreview";
import BlogPreview from "@/components/home/BlogPreview";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [successes, posts] = await Promise.all([
    prisma.successStory.findMany({ orderBy: { order: "asc" }, take: 4 }),
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
  ]);

  return (
    <>
      <HeroSection />
      <FeaturesSection />
      <SpacesSection />
      <SuccessPreview stories={successes} />
      <BlogPreview posts={posts} />
    </>
  );
}
