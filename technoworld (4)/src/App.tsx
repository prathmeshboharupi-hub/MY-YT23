/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { 
  Youtube, 
  Search, 
  Filter, 
  Users, 
  Video, 
  Eye, 
  ArrowRight, 
  ChevronRight, 
  Play, 
  Instagram, 
  Twitter, 
  Github, 
  ExternalLink,
  ChevronUp,
  Cpu,
  Brain,
  Code
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

// --- Types ---
interface VideoItem {
  id: string;
  title: string;
  category: 'Science' | 'GK' | 'Gaming' | 'Sports' | 'Tech';
  thumbnail: string;
  views: string;
  date: string;
  duration: string;
}

interface ChannelStats {
  subscribers: string;
  videos: string;
  views: string;
  description: string;
  logoUrl: string;
  name: string;
}

interface ChannelContext {
  heroTitle: string;
  heroHighlight: string;
  summary: string;
}

// --- Mock Data ---
const MOCK_VIDEOS: VideoItem[] = [
  { id: 'v1', title: 'The Science of Black Holes: Beyond Event Horizon', category: 'Science', thumbnail: 'https://picsum.photos/seed/science1/640/360', views: '12K', date: '2 days ago', duration: '14:22' },
  { id: 'v2', title: 'GK Quiz: How Much Do You Really Know?', category: 'GK', thumbnail: 'https://picsum.photos/seed/gk1/640/360', views: '8.4K', date: '5 days ago', duration: '08:15' },
  { id: 'v3', title: 'Top 5 Gaming Consoles to Watch in 2025', category: 'Gaming', thumbnail: 'https://picsum.photos/seed/gaming1/640/360', views: '25K', date: '1 week ago', duration: '12:40' },
  { id: 'v4', title: 'How AI is Revolutionizing Modern Sports', category: 'Sports', thumbnail: 'https://picsum.photos/seed/sports1/640/360', views: '15K', date: '2 weeks ago', duration: '10:55' },
  { id: 'v5', title: 'Coding the Future: Neural Network Basics', category: 'Tech', thumbnail: 'https://picsum.photos/seed/code1/640/360', views: '42K', date: '3 weeks ago', duration: '22:18' },
  { id: 'v6', title: 'SpaceX Mars Mission: Scientists Reveal New Data', category: 'Science', thumbnail: 'https://picsum.photos/seed/space1/640/360', views: '60K', date: '1 month ago', duration: '18:30' },
  { id: 'v7', title: 'Extreme Physics: Theoretical Parallel Universes', category: 'Science', thumbnail: 'https://picsum.photos/seed/phys1/640/360', views: '33K', date: '1 month ago', duration: '15:20' },
  { id: 'v8', title: 'History of Computing: From Abacus to AI', category: 'Tech', thumbnail: 'https://picsum.photos/seed/hist1/640/360', views: '19K', date: '1 month ago', duration: '25:05' },
  { id: 'v9', title: 'Minecraft RTX: The Ultimate Graphics Showdown', category: 'Gaming', thumbnail: 'https://picsum.photos/seed/mc1/640/360', views: '150K', date: '2 months ago', duration: '09:45' },
];

const MOCK_SHORTS = [
  { id: 'short1', thumbnail: 'https://picsum.photos/seed/short1/360/640', title: 'AI Hack #1' },
  { id: 'short2', thumbnail: 'https://picsum.photos/seed/short2/360/640', title: 'GK Quick Fact' },
  { id: 'short3', thumbnail: 'https://picsum.photos/seed/short3/360/640', title: 'Gaming Pro Tip' },
  { id: 'short4', thumbnail: 'https://picsum.photos/seed/short4/360/640', title: 'Science in 60s' },
];

const MOCK_STATS: ChannelStats = {
  subscribers: '5.4K',
  videos: '450+',
  views: '1.2M+',
  description: 'Hi guys here you will find information about gaming, sports, GK and science. Please subscribe our goal is to reach 100k subscriber before 2027',
  logoUrl: 'https://cdn-icons-png.flaticon.com/512/711/711205.png',
  name: 'TechnoWorld'
};

const MOCK_CONTEXT: ChannelContext = {
  heroTitle: 'Hi guys, here you will find information about',
  heroHighlight: 'Gaming, Sports, GK and Science',
  summary: 'Please subscribe! Our goal is to reach 100k subscribers before 2027. TechnoWorld is dedicated to sharing high-quality insights and entertainment across multiple domains.'
};

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | 'Science' | 'GK' | 'Gaming' | 'Sports' | 'Tech'>('All');
  const [sortBy, setSortBy] = useState<'Newest' | 'Oldest' | 'Most Viewed'>('Newest');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [videos, setVideos] = useState<VideoItem[]>(MOCK_VIDEOS);
  const [shorts, setShorts] = useState<{id: string, thumbnail: string, title: string}[]>(MOCK_SHORTS);
  const [stats, setStats] = useState<ChannelStats>(MOCK_STATS);
  const [context, setContext] = useState<ChannelContext>(MOCK_CONTEXT);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // YouTube API Configuration
  const GEMINI_KEY = process.env.GEMINI_API_KEY;
  const CHANNEL_HANDLE = '@TechnoWorld7-S';

  useEffect(() => {
    const fetchYouTubeData = async () => {
      try {
        // Fetch Channel Data via Proxy
        const channelRes = await fetch(`/api/youtube/channel?handle=${CHANNEL_HANDLE.replace('@', '')}`);
        const channelData = await channelRes.json();
        
        if (channelData.items?.[0]) {
          const s = channelData.items[0].statistics;
          const sn = channelData.items[0].snippet;
          const channelId = channelData.items[0].id;
          
          const newStats = {
            subscribers: parseInt(s.subscriberCount).toLocaleString(),
            videos: s.videoCount,
            views: parseInt(s.viewCount).toLocaleString(),
            description: sn.description,
            logoUrl: sn.thumbnails.high.url,
            name: sn.title
          };

          setStats(newStats);

          // Smart Context Generation (Gemini)
          if (GEMINI_KEY && sn.description) {
            try {
              const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });
              const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: `You are a professional web designer. Extract a punchy hero title, a focus highlight (3-5 words), and a polished summary paragraph from this YouTube channel description. 
                Description: ${sn.description}
                
                Respond ONLY with JSON matching this schema:
                {
                  "heroTitle": "The greeting or intro part",
                  "heroHighlight": "The main focus categories",
                  "summary": "A polished description"
                }`,
                config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      heroTitle: { type: Type.STRING },
                      heroHighlight: { type: Type.STRING },
                      summary: { type: Type.STRING }
                    },
                    required: ["heroTitle", "heroHighlight", "summary"]
                  }
                }
              });

              if (response.text) {
                setContext(JSON.parse(response.text));
              }
            } catch (aiErr) {
              console.error('Gemini error:', aiErr);
            }
          }

          // Fetch Latest Videos via Proxy
          const videoRes = await fetch(`/api/youtube/videos?channelId=${channelId}`);
          const videoData = await videoRes.json();

          if (videoData.items) {
            const videoIds = videoData.items.map((item: any) => item.id.videoId).join(',');
            const detailsRes = await fetch(`/api/youtube/video-details?ids=${videoIds}`);
            const dData = await detailsRes.json();

            const transformedVideos: VideoItem[] = videoData.items.map((item: any, index: number) => {
              const details = dData.items?.[index];
              const duration = details?.contentDetails?.duration || '0:00';
              const matched = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
              const h = matched?.[1] ? `${matched[1]}:` : '';
              const m = matched?.[2] ? (matched[2].length === 1 ? `0${matched[2]}` : matched[2]) : '00';
              const s = matched?.[3] ? (matched[3].length === 1 ? `0${matched[3]}` : matched[3]) : '00';
              
              return {
                id: item.id.videoId,
                title: item.snippet.title,
                thumbnail: item.snippet.thumbnails.high.url,
                views: details ? parseInt(details.statistics.viewCount).toLocaleString() : 'Live',
                date: new Date(item.snippet.publishedAt).toLocaleDateString(),
                category: 'Tech', 
                duration: `${h}${m}:${s}`
              };
            });
            setVideos(transformedVideos);
          }

          // Fetch Popular Shorts via Proxy
          const shortsRes = await fetch(`/api/youtube/videos?channelId=${channelId}&order=viewCount&maxResults=10&videoDuration=short&q=${encodeURIComponent('#shorts')}`);
          const shortsData = await shortsRes.json();
          if (shortsData.items) {
            setShorts(shortsData.items.map((s: any) => ({
              id: s.id.videoId,
              thumbnail: s.snippet.thumbnails.high.url,
              title: s.snippet.title.replace('#shorts', '').trim()
            })));
          }
        }
      } catch (err) {
        console.error('YouTube Proxy Sync Error:', err);
      }
    };

    const timer = setTimeout(() => {
      setIsLoading(false);
      fetchYouTubeData();
    }, 1500);

    const refreshInterval = setInterval(fetchYouTubeData, 5 * 60 * 1000);

    const handleScroll = () => setShowScrollTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timer);
      clearInterval(refreshInterval);
    };
  }, [GEMINI_KEY]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-[#000103] flex items-center justify-center z-[200]">
        {/* Cinematic Backdrop */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-neon-cyan/5 rounded-full blur-[120px] animate-pulse" />
        </div>

        <div className="relative flex flex-col items-center">
          <div className="relative w-32 h-32 mb-8">
            {/* Outer Rings */}
            <motion.div 
              className="absolute inset-0 border-[1px] border-neon-cyan/10 rounded-full"
              animate={{ rotate: -360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            />
            <motion.div 
              className="absolute inset-4 border-[1px] border-neon-purple/20 rounded-full border-t-neon-purple"
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />
            
            {/* Core Logo */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-16 h-16 rounded-full overflow-hidden border-2 border-neon-cyan/30 p-1 bg-black/40 backdrop-blur-xl shadow-[0_0_30px_rgba(0,242,255,0.2)]"
              >
                <img 
                  src={stats.logoUrl} 
                  alt="Channel Nexus" 
                  className="w-full h-full rounded-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>

            {/* Scanning Effect */}
            <motion.div 
              className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent"
              animate={{ top: ['0%', '100%', '0%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col items-center"
          >
            <p className="text-[10px] font-black text-neon-cyan uppercase tracking-[8px] mb-2">{stats.name}</p>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-ping" />
              <p className="text-[8px] font-mono text-gray-500 uppercase tracking-widest leading-none">Establishing Nexus Link...</p>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const filteredVideos = [...videos].filter(video => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      video.title.toLowerCase().includes(query) ||
      video.category.toLowerCase().includes(query);
    
    const matchesCategory = activeCategory === 'All' || video.category === activeCategory;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    if (sortBy === 'Most Viewed') {
      const getVal = (v: string) => {
        const clean = v.replace(/,/g, '');
        if (clean.includes('K')) return parseFloat(clean) * 1000;
        if (clean.includes('M')) return parseFloat(clean) * 1000000;
        return parseFloat(clean) || 0;
      };
      return getVal(b.views) - getVal(a.views);
    }
    const da = new Date(a.date).getTime() || 0;
    const db = new Date(b.date).getTime() || 0;
    return sortBy === 'Newest' ? db - da : da - db;
  });

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen text-[#e2e8f0] font-sans selection:bg-neon-cyan/20">
      <div className="atmosphere" />
      
      {/* Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-neon-cyan origin-left z-[100]"
        style={{ scaleX }}
      />

      {/* Navbar */}
      <nav className="fixed top-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-7xl z-50 glass rounded-2xl">
        <div className="px-8 h-16 flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center shadow-lg border border-white/10">
              <img 
                src={stats.logoUrl} 
                alt="Channel Logo" 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
              />
            </div>
            <span className="font-black text-xl tracking-tighter text-white">
              {stats.name}
            </span>
          </motion.div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            {['Home', 'Videos', 'Shorts', 'About'].map((item) => (
              <a 
                key={item} 
                href={`#${item.toLowerCase()}`}
                className="hover:text-neon-cyan transition-colors"
              >
                {item}
              </a>
            ))}
            <motion.a
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              href="https://www.youtube.com/@TechnoWorld7-S"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2 bg-neon-cyan/10 border border-neon-cyan/50 text-neon-cyan rounded-full text-xs font-black tracking-widest hover:bg-neon-cyan hover:text-black transition-all"
            >
              SUBSCRIBE
            </motion.a>
          </div>

          {/* Mobile Menu Toggle */}
          <button 
            className="md:hidden p-2 text-gray-400"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <div className="w-6 h-0.5 bg-current mb-2" />
            <div className="w-6 h-0.5 bg-current" />
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="relative pt-44 pb-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-12 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-neon-cyan text-[10px] font-black uppercase tracking-[3px] mb-8"
            >
              SIGNAL ACTIVE - {CHANNEL_HANDLE}
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-6xl md:text-8xl font-black mb-8 leading-[0.9] tracking-tighter"
            >
              The Nexus of <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple animate-pulse">Science & Gaming</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-gray-400 text-lg md:text-xl max-w-2xl mb-12 leading-relaxed font-medium"
            >
              Exploring the convergence of gaming, science, and futuristic tech. Join {stats.name} on the road to reaching 100K.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap gap-4 justify-center lg:justify-start"
            >
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="#videos"
                className="px-10 py-4 bg-neon-cyan text-black font-black rounded-xl shadow-[0_0_30px_rgba(0,242,255,0.4)] hover:shadow-[0_0_50px_rgba(0,242,255,0.6)] transition-all"
              >
                ACCESS ARCHIVE
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="https://www.youtube.com/@TechnoWorld7-S"
                className="px-10 py-4 glass text-white font-black rounded-xl hover:bg-white/10 transition-all border border-white/20"
              >
                WATCH LIVE
              </motion.a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Channel Stats */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Subscribers', value: stats.subscribers, icon: Users, color: 'text-neon-cyan' },
              { label: 'Total Content', value: stats.videos, icon: Video, color: 'text-neon-purple' },
              { label: 'Total Views', value: stats.views, icon: Eye, color: 'text-neon-cyan' },
              { label: 'Signal Range', value: 'Global', icon: ExternalLink, color: 'text-neon-purple' },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="p-8 rounded-2xl glass stat-card group hover:bg-white/5 transition-all"
              >
                <div className={`p-2 rounded-lg bg-white/5 w-fit mb-4`}>
                  <stat.icon size={20} className={stat.color} />
                </div>
                <h3 className="text-3xl font-mono font-black mb-1">{stat.value}</h3>
                <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Videos Section */}
      <section id="videos" className="py-24 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div className="flex items-center gap-4">
              <div className="w-1.5 h-12 bg-neon-cyan rounded-full" />
              <div>
                <h2 className="text-3xl md:text-5xl font-black mb-2 flex items-center gap-3">
                  <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                  Latest Transmission
                </h2>
                <p className="text-gray-500 text-xs font-mono uppercase tracking-widest">TechnoWorld // Decoded Archive</p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {['All', 'Science', 'GK', 'Gaming', 'Sports', 'Tech'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat as any)}
                  className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                    activeCategory === cat 
                      ? 'bg-neon-cyan text-black shadow-[0_0_15px_rgba(0,242,255,0.3)]' 
                      : 'glass text-gray-500 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-12">
            {/* Search Bar */}
            <div className="relative flex-grow max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
              <input 
                type="text" 
                placeholder="Search titles or categories (e.g. Science, Gaming)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-6 text-sm text-white focus:outline-none focus:border-neon-cyan transition-all font-mono"
              />
            </div>

            {/* Sort Filter */}
            <div className="flex items-center gap-3 glass p-1.5 rounded-xl border border-white/5">
              <Filter size={14} className="ml-3 text-neon-cyan" />
              <div className="flex gap-1">
                {(['Newest', 'Oldest', 'Most Viewed'] as const).map((option) => (
                  <button
                    key={option}
                    onClick={() => setSortBy(option)}
                    className={`px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${
                      sortBy === option 
                        ? 'bg-white/10 text-white' 
                        : 'text-gray-600 hover:text-gray-400'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Video Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredVideos.map((video, idx) => (
                <motion.a
                  layout
                  key={video.id + idx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  href={`https://www.youtube.com/watch?v=${video.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group glass rounded-2xl overflow-hidden cursor-pointer flex flex-col"
                >
                  <div className="aspect-video relative overflow-hidden bg-gray-900">
                    <img 
                      src={video.thumbnail} 
                      alt={video.title} 
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-12 h-12 rounded-full glass border border-white/30 flex items-center justify-center">
                        <Play fill="white" size={20} className="ml-1" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-0.5 rounded text-[10px] text-white font-mono">
                      {video.duration}
                    </div>
                  </div>
                  
                  <div className="p-5 flex flex-col flex-grow">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-neon-cyan text-[9px] font-black uppercase tracking-widest">
                        {video.category}
                      </span>
                      <span className="text-gray-600 font-mono text-[9px] uppercase tracking-widest">• {video.date}</span>
                    </div>
                    <h3 className="text-sm font-bold text-gray-200 line-clamp-2 flex-grow group-hover:text-white transition-colors mb-4 leading-tight">
                      {video.title}
                    </h3>
                    <div className="flex items-center justify-between text-[10px] font-mono text-gray-500 pt-4 border-t border-white/5 uppercase tracking-widest">
                      <span>{video.views} Views</span>
                      <span className="text-neon-cyan font-black">Watch Now</span>
                    </div>
                  </div>
                </motion.a>
              ))}
            </AnimatePresence>
          </div>
          
          {filteredVideos.length === 0 && (
            <div className="text-center py-24 glass rounded-3xl border border-dashed border-white/10">
              <Search className="mx-auto mb-4 text-gray-600" size={40} />
              <p className="text-lg font-bold text-gray-500 uppercase tracking-widest">No matching transmissions found.</p>
            </div>
          )}
        </div>
      </section>

      {/* Shorts Section */}
      <section id="shorts" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="glass p-8 rounded-3xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
               <div>
                  <h2 className="text-xs font-black text-neon-purple uppercase tracking-[4px] mb-2">Rapid Signal</h2>
                  <h3 className="text-3xl font-black">Popular Shorts</h3>
               </div>
               <motion.a 
                whileHover={{ scale: 1.05 }}
                href="https://www.youtube.com/@TechnoWorld7-S/shorts"
                className="px-6 py-2 glass rounded-full text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all"
              >
                Access All Signal
              </motion.a>
            </div>

            <div className="flex overflow-x-auto gap-4 pb-4 no-scrollbar">
              {shorts.map((short) => (
                <motion.a
                  key={short.id}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.youtube.com/shorts/${short.id}`}
                  whileHover={{ y: -5 }}
                  className="flex-none w-[120px] h-[180px] glass rounded-xl overflow-hidden relative group border border-white/5"
                >
                  <img 
                    src={short.thumbnail} 
                    alt={short.title} 
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-500" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-3">
                    <p className="text-[9px] font-bold text-white uppercase tracking-tight line-clamp-2">{short.title}</p>
                  </div>
                </motion.a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-32 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-block p-1.5 rounded-lg glass border-neon-cyan/30 mb-8">
               <Brain className="text-neon-cyan w-8 h-8" />
            </div>
            <h2 className="text-5xl font-black leading-[0.9] tracking-tighter mb-8">
              {context.heroTitle} <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-cyan">{context.heroHighlight}</span>
            </h2>
            <p className="text-gray-500 text-lg leading-relaxed mb-10 font-medium">
              {context.summary}
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Gaming & Sports', desc: 'In-depth analysis and highlights' },
                { title: 'GK & Science', desc: 'Expanding knowledge and curiosity' },
              ].map((item) => (
                <div key={item.title} className="p-6 rounded-xl glass border-white/5">
                  <h4 className="font-black uppercase tracking-widest text-white text-xs mb-1">{item.title}</h4>
                  <p className="text-gray-600 text-[10px] font-mono leading-tight">{item.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="flex justify-center"
          >
            <div className="relative w-full max-w-lg aspect-square">
               <div className="absolute inset-0 bg-neon-purple/10 rounded-full blur-[100px] animate-pulse" />
               <div className="relative h-full w-full glass rounded-[48px] overflow-hidden border border-white/10 p-2 group">
                  <img 
                    src="https://picsum.photos/seed/techno10/1000/1000" 
                    alt="Channel Hero" 
                    className="w-full h-full object-cover rounded-[40px] opacity-90 group-hover:opacity-100 transition-all duration-1000"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/20 to-neon-cyan/20 opacity-40" />
               </div>
               <div className="absolute -bottom-10 -right-10 glass p-8 rounded-3xl border border-white/10 shadow-2xl z-20">
                  <p className="text-[10px] font-black text-neon-cyan uppercase tracking-[3px] mb-1">Status</p>
                  <p className="text-2xl font-mono text-white animate-pulse">UP-LINKED</p>
               </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 font-mono text-[10px] text-gray-600 uppercase tracking-widest">
          <div>© {new Date().getFullYear()} {stats.name.toUpperCase()} // SYSTEMS OPERATIONAL</div>
          
          <div className="flex gap-8">
            <a href="#" className="hover:text-neon-cyan transition-colors">Twitter</a>
            <a href="#" className="hover:text-neon-cyan transition-colors">Instagram</a>
            <a href="#" className="hover:text-neon-cyan transition-colors">YouTube</a>
          </div>
        </div>
      </footer>

      {/* Back to Top */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 p-4 rounded-full bg-cyan-500 text-black shadow-2xl z-50 hover:bg-cyan-400 transition-all"
          >
            <ChevronUp size={24} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
