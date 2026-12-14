import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SEED_COMMENTS, SEED_USERS, SEED_VIDEOS } from "../src/lib/seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding PostgreSQL database...");
  const defaultPasswordHash = await bcrypt.hash("password123", 10);

  for (const u of SEED_USERS) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        name: u.name,
        handle: u.handle,
        avatarUrl: u.avatarUrl,
        bannerUrl: u.bannerUrl,
        bio: u.bio,
      },
      create: {
        id: u.id,
        name: u.name,
        handle: u.handle,
        email: u.email,
        passwordHash: defaultPasswordHash,
        avatarUrl: u.avatarUrl,
        bannerUrl: u.bannerUrl,
        bio: u.bio,
      },
    });
  }

  for (const v of SEED_VIDEOS) {
    const createdAt = new Date(Date.now() - v.daysAgo * 86400_000);
    await prisma.video.upsert({
      where: { id: v.id },
      update: {
        title: v.title,
        description: v.description,
        videoUrl: v.videoUrl,
        thumbnailUrl: v.thumbnailUrl,
        duration: v.duration,
        category: v.category,
        tags: v.tags,
      },
      create: {
        id: v.id,
        title: v.title,
        description: v.description,
        videoUrl: v.videoUrl,
        thumbnailUrl: v.thumbnailUrl,
        duration: v.duration,
        category: v.category,
        tags: v.tags,
        views: v.views,
        channelId: v.channelId,
        createdAt,
      },
    });
  }

  for (const c of SEED_COMMENTS) {
    const createdAt = new Date(Date.now() - c.hoursAgo * 3600_000);
    await prisma.comment.upsert({
      where: { id: c.id },
      update: { content: c.content },
      create: {
        id: c.id,
        videoId: c.videoId,
        authorId: c.authorId,
        content: c.content,
        parentId: c.parentId ?? null,
        createdAt,
      },
    });
  }

  // Seed some initial subscriptions & likes so channels have realistic counts
  const starterSubs: [string, string][] = [
    ["user_cloudscale", "user_devforge"],
    ["user_quantum", "user_devforge"],
    ["user_synthwave", "user_devforge"],
    ["user_devforge", "user_blender"],
    ["user_cloudscale", "user_blender"],
    ["user_devforge", "user_cloudscale"],
    ["user_quantum", "user_synthwave"],
  ];

  for (const [subscriberId, channelId] of starterSubs) {
    await prisma.subscription.upsert({
      where: { subscriberId_channelId: { subscriberId, channelId } },
      update: {},
      create: { subscriberId, channelId },
    });
  }

  console.log(
    `Seeded ${SEED_USERS.length} channels, ${SEED_VIDEOS.length} videos, ${SEED_COMMENTS.length} comments.`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
