export interface SeedUser {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
}

export interface SeedVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  category: string;
  tags: string[];
  views: number;
  channelId: string;
  daysAgo: number;
}

export interface SeedComment {
  id: string;
  videoId: string;
  authorId: string;
  content: string;
  parentId?: string;
  hoursAgo: number;
}

export const SEED_USERS: SeedUser[] = [
  {
    id: "user_devforge",
    name: "TechPulse Reviews",
    handle: "@techpulse",
    email: "devforge@example.com",
    avatarUrl: "/avatars/devforge.svg",
    bannerUrl: "/thumbnails/galaxy-tab.jpg",
    bio: "Hands-on gadget reviews, display tests, smartphone cameras, and everyday tech breakdowns.",
  },
  {
    id: "user_blender",
    name: "Blender Open Studio",
    handle: "@blenderstudio",
    email: "blender@example.com",
    avatarUrl: "/avatars/blender.svg",
    bannerUrl: "/thumbnails/sintel-trailer.jpg",
    bio: "Open-source animated short films, VFX breakdowns, and indie cinema showcases.",
  },
  {
    id: "user_cloudscale",
    name: "MediaDaily Network",
    handle: "@mediadaily",
    email: "cloudscale@example.com",
    avatarUrl: "/avatars/cloudscale.svg",
    bannerUrl: "/thumbnails/daily-scoop.jpg",
    bio: "Daily news recaps, live field reports, and tech culture commentary.",
  },
  {
    id: "user_synthwave",
    name: "Sound & Style",
    handle: "@soundstyle",
    email: "synth@example.com",
    avatarUrl: "/avatars/synthwave.svg",
    bannerUrl: "/thumbnails/clip-9.jpg",
    bio: "Wireless audio showcases, industrial product design, and lifestyle tech highlights.",
  },
  {
    id: "user_quantum",
    name: "Science & Aero Lab",
    handle: "@sciencelab",
    email: "quantum@example.com",
    avatarUrl: "/avatars/quantumlab.svg",
    bannerUrl: "/thumbnails/nasa-impact3.jpg",
    bio: "Aerospace engineering demonstrations, health wearables, and smart thermal engineering.",
  },
  {
    id: "user_rustacean",
    name: "Mobile Insider",
    handle: "@mobileinsider",
    email: "rust@example.com",
    avatarUrl: "/avatars/rustacean.svg",
    bannerUrl: "/thumbnails/tech-zoom.jpg",
    bio: "Smartphone camera zoom tests, stylus workflows, and unboxing walkthroughs.",
  },
  {
    id: "user_pixelcraft",
    name: "PixelCraft Gaming",
    handle: "@pixelcraft",
    email: "pixel@example.com",
    avatarUrl: "/avatars/pixelcraft.svg",
    bannerUrl: "/thumbnails/game-opt.jpg",
    bio: "Arcade game reviews, OLED gaming display benchmarks, and frame-rate showcases.",
  },
];

export const SEED_VIDEOS: SeedVideo[] = [
  {
    id: "vid_sys_design",
    title: "Samsung Galaxy Tab S8 — Digital Art Studio & Pro Workflow",
    description:
      "See how creators sketch, paint, and multitask seamlessly in the studio with the Galaxy Tab S8 display and ultra-low-latency S Pen.",
    videoUrl: "/samples/galaxy-tab.mp4",
    thumbnailUrl: "/thumbnails/galaxy-tab.jpg",
    duration: 30,
    category: "Technology",
    tags: ["samsung", "galaxy-tab", "tablet", "digital-art"],
    views: 482310,
    channelId: "user_devforge",
    daysAgo: 2,
  },
  {
    id: "vid_nextjs_arch",
    title: "LG Optimus 4X HD — Portable Outlook & Mobile Market Analytics",
    description:
      "Checking market analysis charts, downloading attachments on the go, and navigating spreadsheets directly from the LG Optimus 4X HD smartphone.",
    videoUrl: "/samples/lg-smart.mp4",
    thumbnailUrl: "/thumbnails/lg-smart.jpg",
    duration: 47,
    category: "Technology",
    tags: ["lg", "smartphone", "productivity", "mobile"],
    views: 319400,
    channelId: "user_devforge",
    daysAgo: 5,
  },
  {
    id: "vid_bunny_4k",
    title: "Samsung Galaxy Z Flip4 — Unboxing & What's Inside the Box",
    description:
      "A clean overhead unboxing of the Samsung Galaxy Z Flip4, inspecting the quick start guide, USB-C to USB-C data cable, and SIM ejector tool.",
    videoUrl: "/samples/tech-3.mp4",
    thumbnailUrl: "/thumbnails/tech-3.jpg",
    duration: 73,
    category: "Technology",
    tags: ["samsung", "zflip4", "unboxing", "foldable"],
    views: 2840190,
    channelId: "user_rustacean",
    daysAgo: 14,
  },
  {
    id: "vid_sintel",
    title: "Sintel — Fantasy CGI Short Film Trailer | Blender Foundation",
    description:
      "A lonely young woman, Sintel, helps and befriends a dragon, whom she names Scales. Official Blender Foundation open-movie trailer with full orchestral score.",
    videoUrl: "/samples/sintel-trailer.mp4",
    thumbnailUrl: "/thumbnails/sintel-trailer.jpg",
    duration: 52,
    category: "Cinematography",
    tags: ["cgi", "short-film", "fantasy", "blender"],
    views: 1954200,
    channelId: "user_blender",
    daysAgo: 21,
  },
  {
    id: "vid_tears_steel",
    title: "Samsung Smart TV — Streaming Foxtel App Hands-On",
    description:
      "Exploring live channels and on-demand streaming directly on Samsung Smart TVs without extra set-top boxes.",
    videoUrl: "/samples/tech-2.mp4",
    thumbnailUrl: "/thumbnails/tech-2.jpg",
    duration: 32,
    category: "Technology",
    tags: ["smart-tv", "samsung", "streaming", "foxtel"],
    views: 1120450,
    channelId: "user_devforge",
    daysAgo: 30,
  },
  {
    id: "vid_ai_agents",
    title: "Samsung Galaxy S20 FE 5G — 30x Space Zoom Camera Test",
    description:
      "Testing 1x, 2x, 10x, and 30x Space Zoom framing on the Samsung Galaxy S20 FE 5G camera array.",
    videoUrl: "/samples/tech-zoom.mp4",
    thumbnailUrl: "/thumbnails/tech-zoom.jpg",
    duration: 21,
    category: "Technology",
    tags: ["camera", "zoom", "samsung", "5g"],
    views: 615800,
    channelId: "user_rustacean",
    daysAgo: 3,
  },
  {
    id: "vid_postgres_opt",
    title: "Studio 12 Daily Scoop — The TLC Story & Pop Culture Recap",
    description:
      "Entertainment news roundup covering music biopics, behind-the-scenes interviews, and trending pop culture stories.",
    videoUrl: "/samples/daily-scoop.mp4",
    thumbnailUrl: "/thumbnails/daily-scoop.jpg",
    duration: 90,
    category: "Podcasts",
    tags: ["entertainment", "news", "pop-culture", "recap"],
    views: 247900,
    channelId: "user_cloudscale",
    daysAgo: 6,
  },
  {
    id: "vid_cloud_upload",
    title: "Samsung Galaxy S III — AllShare Group Cast Demo",
    description:
      "Sharing photos, slides, and screens simultaneously across multiple phones in real time using AllShare Group Cast.",
    videoUrl: "/samples/clip-10.mp4",
    thumbnailUrl: "/thumbnails/clip-10.jpg",
    duration: 30,
    category: "Technology",
    tags: ["samsung", "allshare", "wireless", "sharing"],
    views: 164300,
    channelId: "user_devforge",
    daysAgo: 9,
  },
  {
    id: "vid_lofi_beats",
    title: "LG G8 ThinQ — Air Motion Gesture Shot Hands-Free Selfie",
    description:
      "Capturing hands-free portraits using ToF Z-Camera Air Motion gestures on the LG G8 ThinQ.",
    videoUrl: "/samples/lg-selfie.mp4",
    thumbnailUrl: "/thumbnails/lg-selfie.jpg",
    duration: 35,
    category: "Technology",
    tags: ["lg-g8", "gesture", "camera", "selfie"],
    views: 892100,
    channelId: "user_devforge",
    daysAgo: 1,
  },
  {
    id: "vid_elephants",
    title: "Ted Can & Can't Jump — Comedy Short Film",
    description:
      "An energetic rooftop comedy skit featuring Ted testing out dramatic leaps with a briefcase in hand.",
    videoUrl: "/samples/ted-talk.mp4",
    thumbnailUrl: "/thumbnails/ted-talk.jpg",
    duration: 18,
    category: "Cinematography",
    tags: ["comedy", "short-film", "skit"],
    views: 430800,
    channelId: "user_blender",
    daysAgo: 45,
  },
  {
    id: "vid_quantum",
    title: "NASA Aircraft Crash Impact Engineering Demonstration (Part 3)",
    description:
      "Historical NASA Langley structural crash impact test footage analyzing airframe deceleration and safety engineering.",
    videoUrl: "/samples/nasa-impact3.mp4",
    thumbnailUrl: "/thumbnails/nasa-impact3.jpg",
    duration: 13,
    category: "Science",
    tags: ["nasa", "aerospace", "engineering", "physics"],
    views: 538200,
    channelId: "user_quantum",
    daysAgo: 11,
  },
  {
    id: "vid_raytracing",
    title: "Dyad Gameplay Review — Psychedelic Neon Arcade Shooter",
    description:
      "High-speed neon tunnel racing and enemy lancing gameplay breakdown of Dyad with reactive electronic audio.",
    videoUrl: "/samples/dyad-game.mp4",
    thumbnailUrl: "/thumbnails/dyad-game.jpg",
    duration: 160,
    category: "Gaming",
    tags: ["dyad", "arcade", "gameplay", "review"],
    views: 374600,
    channelId: "user_pixelcraft",
    daysAgo: 8,
  },
  {
    id: "vid_docker_k8s",
    title: "LG DUALCOOL — Smart Auto-Cleaning & Energy Saving Cooling Tech",
    description:
      "Inside the heat-exchanger auto-cleaning cycle and dual-inverter energy efficiency features of LG DUALCOOL systems.",
    videoUrl: "/samples/clip-5.mp4",
    thumbnailUrl: "/thumbnails/clip-5.jpg",
    duration: 28,
    category: "Science",
    tags: ["engineering", "cooling", "energy-saving", "lg"],
    views: 512400,
    channelId: "user_quantum",
    daysAgo: 4,
  },
  {
    id: "vid_react_perf",
    title: "Samsung Galaxy Note10 Lite — Power of the S Pen Creative Demo",
    description:
      "Remote camera shutter, air actions, and precision note-taking powered by the Bluetooth S Pen on Galaxy Note10 Lite.",
    videoUrl: "/samples/tech-1.mp4",
    thumbnailUrl: "/thumbnails/tech-1.jpg",
    duration: 18,
    category: "Technology",
    tags: ["spen", "note10", "samsung", "stylus"],
    views: 428700,
    channelId: "user_rustacean",
    daysAgo: 3,
  },
  {
    id: "vid_rust_wasm",
    title: "Samsung Galaxy Watch5 — Smart Sleep & Wellness Tracking",
    description:
      "Tracking nightly sleep stages, recovery metrics, and daily wellness insights with the Galaxy Watch5.",
    videoUrl: "/samples/clip-8.mp4",
    thumbnailUrl: "/thumbnails/clip-8.jpg",
    duration: 25,
    category: "Science",
    tags: ["smartwatch", "health", "sleep-tracking", "wearables"],
    views: 289300,
    channelId: "user_quantum",
    daysAgo: 7,
  },
  {
    id: "vid_neural_nets",
    title: "Galaxy Buds & Animated Gift Guide — Wireless Audio Showcase",
    description:
      "Colorful animated showcase highlighting wireless Galaxy Buds audio clarity and gift ideas.",
    videoUrl: "/samples/clip-9.mp4",
    thumbnailUrl: "/thumbnails/clip-9.jpg",
    duration: 31,
    category: "Music",
    tags: ["earbuds", "audio", "music", "animation"],
    views: 743900,
    channelId: "user_synthwave",
    daysAgo: 1,
  },
  {
    id: "vid_cyber_audio",
    title: "LG Modern Home Appliances — Brushed Steel Minimalist Design",
    description:
      "Closer look at brushed metallic handles, recessed contours, and modern industrial appliance design.",
    videoUrl: "/samples/lg-design.mp4",
    thumbnailUrl: "/thumbnails/lg-design.jpg",
    duration: 7,
    category: "System Design",
    tags: ["industrial-design", "minimalism", "hardware"],
    views: 641200,
    channelId: "user_synthwave",
    daysAgo: 2,
  },
  {
    id: "vid_unreal_vfx",
    title: "LG OLED evo — Game Optimizer Mode & Low-Latency Gaming",
    description:
      "Configuring FPS, RPG, and RTS picture presets inside the LG OLED evo Game Optimizer dashboard for fast-paced sci-fi action.",
    videoUrl: "/samples/game-opt.mp4",
    thumbnailUrl: "/thumbnails/game-opt.jpg",
    duration: 23,
    category: "Gaming",
    tags: ["oled", "gaming", "display", "fps"],
    views: 985100,
    channelId: "user_pixelcraft",
    daysAgo: 5,
  },
  {
    id: "vid_founder_pod",
    title: "Live Capitol Hill Field Report — Inauguration Day Preview",
    description:
      "On-location news correspondent previewing preparations, staging, and crowd logistics ahead of the ceremony.",
    videoUrl: "/samples/clip-4.mp4",
    thumbnailUrl: "/thumbnails/clip-4.jpg",
    duration: 45,
    category: "Podcasts",
    tags: ["news", "field-report", "broadcast", "live"],
    views: 194500,
    channelId: "user_cloudscale",
    daysAgo: 6,
  },
  {
    id: "vid_jwst_cosmos",
    title: "Road Trip Vlog — Navigating Rush Hour Scramble",
    description:
      "POV passenger-seat vlog capturing high-energy commentary while weaving through busy city traffic.",
    videoUrl: "/samples/clip-3.mp4",
    thumbnailUrl: "/thumbnails/clip-3.jpg",
    duration: 36,
    category: "Cinematography",
    tags: ["vlog", "pov", "roadtrip"],
    views: 832600,
    channelId: "user_cloudscale",
    daysAgo: 10,
  },
];

export const SEED_COMMENTS: SeedComment[] = [
  {
    id: "cmt_1",
    videoId: "vid_sys_design",
    authorId: "user_rustacean",
    content: "The studio drawing workflow on that large display looks super smooth.",
    hoursAgo: 14,
  },
  {
    id: "cmt_2",
    videoId: "vid_sys_design",
    authorId: "user_synthwave",
    content: "Love the natural lighting in the studio shot!",
    hoursAgo: 8,
  },
  {
    id: "cmt_3",
    videoId: "vid_sys_design",
    authorId: "user_devforge",
    parentId: "cmt_1",
    content: "Thanks! Testing the S Pen tilt sensitivity in an upcoming video.",
    hoursAgo: 6,
  },
  {
    id: "cmt_4",
    videoId: "vid_unreal_vfx",
    authorId: "user_devforge",
    content: "The Game Optimizer HUD overlay makes switching between FPS and RPG presets effortless.",
    hoursAgo: 20,
  },
  {
    id: "cmt_5",
    videoId: "vid_sintel",
    authorId: "user_pixelcraft",
    content: "Blender Foundation's animation and orchestral score still hold up amazingly well.",
    hoursAgo: 36,
  },
  {
    id: "cmt_6",
    videoId: "vid_raytracing",
    authorId: "user_synthwave",
    content: "Dyad's neon visuals + reactive soundtrack are pure sensory overload in the best way.",
    hoursAgo: 5,
  },
  {
    id: "cmt_7",
    videoId: "vid_quantum",
    authorId: "user_devforge",
    content: "Fascinating archival NASA structural impact test footage!",
    hoursAgo: 11,
  },
];
