import HeroSection from "@/components/home/HeroSection";
import AboutCarousel from "@/components/AboutCarousel";
import QuickAccessRow from "@/components/home/QuickAccessRow";
import ServicesSection from "@/components/home/ServicesSection";
import EduShots from "@/components/home/EduShots";
import { prisma } from "@/lib/prisma";
import { getLatestNews } from "@/lib/newsFeed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [posts, news] = await Promise.all([
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    getLatestNews(4),
  ]);

  return (
    <>
      <HeroSection />
      <AboutCarousel />
      <QuickAccessRow news={news} />
      <ServicesSection />
      <EduShots posts={posts} />
    </>
  );
}
