import { useState, useEffect, useRef, useMemo, lazy, Suspense } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTimers } from "@/hooks/use-timers";
import { useConfetti } from "./Confetti";
import { Balloons } from "./Balloons";
import { Sparkles } from "./Sparkles";
import { Modal } from "./Modal";
import { HeartProgression } from "./HeartProgression";
import { TypeWriter } from "./TypeWriter";
import { useSoundManager } from "./SoundManager";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { useTranslation } from "@/i18n";
import { Car, Trophy, Share2 } from "lucide-react";
import { SoundToggle } from "./SoundToggle";
import { getTemplateEmojiKit, normalizeToEmoji } from "@/config/emojiKits";

const PhotoGallery = lazy(() => import("./PhotoGallery").then((m) => ({ default: m.PhotoGallery })));
const BalloonPopGame = lazy(() => import("./BalloonPopGame").then((m) => ({ default: m.BalloonPopGame })));
const CakeCutting = lazy(() => import("./CakeCutting").then((m) => ({ default: m.CakeCutting })));
const EnvelopeLetterScene = lazy(() => import("./EnvelopeLetterScene").then((m) => ({ default: m.EnvelopeLetterScene })));
const BirthdayQuiz = lazy(() => import("./BirthdayQuiz").then((m) => ({ default: m.BirthdayQuiz })));
const WishDeck = lazy(() => import("./WishDeck").then((m) => ({ default: m.WishDeck })));
const HeartTree = lazy(() => import("./HeartTree").then((m) => ({ default: m.HeartTree })));
const VideoGallery = lazy(() => import("./VideoGallery").then((m) => ({ default: m.VideoGallery })));
const FinalSurprise = lazy(() => import("./FinalSurprise").then((m) => ({ default: m.FinalSurprise })));
const ShareCelebrationModal = lazy(() => import("./ShareCelebrationModal").then((m) => ({ default: m.ShareCelebrationModal })));

const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2, delayChildren: 0.5 } },
};
const itemVariants = {
    hidden: { y: 30, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.8, ease: "easeOut" as const } },
};

const MAX_FLOATING_EMOJIS = 12;
const FLOATING_EMOJI_DURATION_S = 2.5;

export const MainBirthday = () => {
    const [visible, setVisible] = useState(false);
    const [emojis, setEmojis] = useState<{
        id: number;
        emoji: string;
        x: number;
    }[]>([]);
    const [cakeClicks, setCakeClicks] = useState(0);
    const cakeClicksRef = useRef(0);
    const [megaSurprise, setMegaSurprise] = useState(false);
    const [giftStage, setGiftStage] = useState<'closed' | 'party' | 'open'>('closed');
    const [shareOpen, setShareOpen] = useState(false);
    const { addTimer } = useTimers();
    const { fireConfetti, fireCannon, fireStars } = useConfetti();
    const gift = useConfetti();
    const { playReveal, playPop, playBoom, setBgVolume } = useSoundManager();
    const { config } = useBirthdayStore();
    const { t, isHindi, isBengali, isFrench } = useTranslation();
    const { name, age, relationship, favoriteColor, senderName } = config;
    const isMobile = useIsMobile();
    const reduceMotion = useReducedMotion();
    const shouldAnimate = !isMobile && !reduceMotion;
    const primaryColor = favoriteColor || '#FF6B6B';
    const emojiKit = useMemo(() => getTemplateEmojiKit(config), [config]);
    const specialCode = useMemo(() => {
        const template = relationship === 'partner' ? 'LOVE' : relationship === 'friend' ? 'LEGEND' : 'HOME';
        const interestMap = [
            { key: 'car', code: 'RIDE' },
            { key: 'music', code: 'BEATS' },
            { key: 'coding', code: 'CODE' },
            { key: 'travel', code: 'TRIP' },
            { key: 'food', code: 'FEAST' },
            { key: 'art', code: 'ART' },
            { key: 'space', code: 'STAR' },
            { key: 'nature', code: 'BLOOM' },
        ];
        const matchedInterest = config.interests?.map((interest) => interest.toLowerCase().trim()).find((interest) => interestMap.some((item) => interest.includes(item.key)));
        const interestTag = matchedInterest
            ? interestMap.find((item) => matchedInterest.includes(item.key))?.code
            : 'SPARK';
        return `${template}-${interestTag}-${String(new Date().getFullYear()).slice(-2)}`;
    }, [relationship, config.interests]);
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const springX = useSpring(mouseX, { damping: 20, stiffness: 150 });
    const springY = useSpring(mouseY, { damping: 20, stiffness: 150 });
    const handleMouseMove = (e: React.MouseEvent) => {
        if (!shouldAnimate)
            return;
        const { clientX, clientY } = e;
        const moveX = (clientX - window.innerWidth / 2) / 25;
        const moveY = (clientY - window.innerHeight / 2) / 25;
        mouseX.set(moveX);
        mouseY.set(moveY);
    };
    const openGift = () => {
        if (giftStage !== 'closed')
            return;
        setGiftStage('party');
        playBoom();
    };
    useEffect(() => {
        if (giftStage !== 'party') return;
        gift.fireConfetti();
        gift.fireStars();
        const timer = window.setTimeout(() => setGiftStage('open'), 2000);
        return () => window.clearTimeout(timer);
    }, [giftStage, gift]);
    useEffect(() => {
        setBgVolume(0.4);
        const timers = [
            setTimeout(() => setVisible(true), 100),
            setTimeout(() => { playBoom(); }, 600),
            setTimeout(() => { playReveal(); }, 1200),
            setTimeout(() => { fireCannon(); playBoom(); }, 2000),
        ];
        return () => timers.forEach(clearTimeout);
    }, [playReveal, playBoom, setBgVolume, fireCannon]);
    const addEmoji = () => {
        if (typeof navigator !== 'undefined' && navigator.vibrate)
            navigator.vibrate(50);
        playPop();
        let emojiList = emojiKit.celebration?.length > 0
            ? [...emojiKit.celebration]
            : relationship === 'partner'
                ? ["💖", "💕", "💍", "💘", "💋", "🌹", "✨", "💫"]
                : relationship === 'friend'
                    ? ["🎉", "😎", "🍻", "🍕", "⭐", "🔥", "🎈", "🥳"]
                    : ["🎉", "🥳", "💖", "⭐", "🎈", "🎊", "🎁", "🎂", "✨", "💫"];
        if (config.favoriteEmojis?.length > 0) {
            const normalizedFavs = config.favoriteEmojis.map(normalizeToEmoji).filter(Boolean);
            emojiList = [...emojiList, ...normalizedFavs];
        }
        const newEmoji = {
            id: Date.now() + Math.random(),
            emoji: emojiList[Math.floor(Math.random() * emojiList.length)],
            x: 20 + Math.random() * 60,
        };
        setEmojis((prev) => (prev.length >= MAX_FLOATING_EMOJIS ? prev : [...prev, newEmoji]));
        addTimer(() => setEmojis((prev) => (prev.includes(newEmoji) ? prev.filter((e) => e !== newEmoji) : prev)), FLOATING_EMOJI_DURATION_S * 1000);
    };
    const handleCakeClick = () => {
        addEmoji();
        cakeClicksRef.current += 1;
        if (cakeClicksRef.current === 7) {
            setMegaSurprise(true);
            playBoom();
            playReveal();
            fireCannon();
            fireStars();
            fireConfetti({ particleCount: isMobile ? 120 : 500, spread: isMobile ? 140 : 200 });
            if (typeof navigator !== 'undefined' && navigator.vibrate)
                navigator.vibrate([100, 50, 100, 50, 300]);
            addTimer(() => setMegaSurprise(false), 3000);
            cakeClicksRef.current = 0;
        }
        setCakeClicks(cakeClicksRef.current);
    };
    const sparkleCount = isMobile ? 4 : 6;
    const balloonCount = isMobile ? 4 : 6;
    return (<div onMouseMove={shouldAnimate ? handleMouseMove : undefined} className={`min-h-screen transition-opacity duration-1000 w-full max-w-[100vw] overflow-x-hidden ${visible ? "opacity-100" : "opacity-0"} ${megaSurprise ? "animate-screen-shake" : ""}`} style={{ background: 'transparent' }}>
      <SoundToggle />
      <Balloons count={balloonCount}/>
      <Sparkles count={sparkleCount}/>

      
      {megaSurprise && (<div className="fixed inset-0 z-[100] bg-white/20 backdrop-blur-sm pointer-events-none animate-flash flex items-center justify-center">
          <p role="status" aria-live="assertive" className="text-6xl md:text-9xl font-black text-white drop-shadow-2xl animate-bounce">MEGA SURPRISE! 🎊</p>
        </div>)}

      {/* No AnimatePresence here: during steady clicking it would keep removed emojis on the page and break the cap */}
      {emojis.map((e) => (<motion.div key={e.id} initial={{ opacity: 0, y: 100, x: `${e.x}%` }} animate={{ opacity: [0, 1, 0], y: -600, rotate: 360 }} transition={{ duration: FLOATING_EMOJI_DURATION_S, ease: "easeOut", opacity: { duration: FLOATING_EMOJI_DURATION_S, ease: "easeOut", times: [0, 0.8, 1] } }} className="fixed z-50 text-5xl pointer-events-none">
          {e.emoji}
        </motion.div>))}

      
      <motion.header initial="hidden" animate="visible" variants={containerVariants} className="relative min-h-[92vh] flex flex-col items-center justify-center text-center px-4 py-10 overflow-hidden">
        <motion.div style={{ x: springX, y: springY }} className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-[150%] h-[150%] bg-[radial-gradient(circle,var(--color-primary)_0%,transparent_70%)] opacity-[0.05]"/>
        </motion.div>

        <motion.div variants={itemVariants} className="mb-3 relative z-10">
          <div className="flex justify-center mb-3 scale-90 sm:scale-95"><HeartProgression stage={4}/></div>
          <motion.button type="button" aria-label={t('common.clickMoreTimes', { count: 7 - cakeClicks })} whileHover={shouldAnimate ? { scale: 1.2, rotate: relationship === 'friend' ? [0, -10, 10, 0] : [0, -5, 5, 0] } : undefined} whileTap={{ scale: 0.9 }} className="block mx-auto text-6xl sm:text-7xl md:text-8xl mb-2 cursor-pointer drop-shadow-[0_0_50px_var(--color-primary)]" onClick={handleCakeClick}>
            🎂
          </motion.button>
          {cakeClicks > 0 && cakeClicks < 7 && (<p role="status" className="text-primary font-bold animate-pulse">{t('common.clickMoreTimes', { count: 7 - cakeClicks })}</p>)}
        </motion.div>

        <motion.h1 variants={itemVariants} className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black mb-2 break-words leading-tight px-2">
          <span className="bg-gradient-to-r from-[var(--color-primary)] via-[hsl(45,100%,75%)] to-[hsl(200,80%,70%)] bg-clip-text text-transparent animate-gradient-shift drop-shadow-[0_4px_30px_rgba(255,255,255,0.3)]">
            {age ? t('common.happyNthBirthday', { age }) : t('common.happyBirthday')}
          </span>
        </motion.h1>

        <motion.h2 variants={itemVariants} className="font-display text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-black text-foreground animate-glow-pulse mb-5 break-words leading-none px-2">
          <TypeWriter text={`${name}!`} speed={120} delay={1500} cursor={false}/>
        </motion.h2>

        {/* Env-Driven Personalization Interests Pill Strip */}
        {(config.interests || []).length > 0 && (
          <motion.div variants={itemVariants} className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 max-w-2xl mx-auto px-4 mt-1">
            {(config.interests || []).slice(0, 5).map((interest, idx) => (
              <span
                key={`int-${idx}`}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase text-white/90 border border-white/20 shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor}40, rgba(255,255,255,0.06))`,
                }}
              >
                ✦ {interest}
              </span>
            ))}
          </motion.div>
        )}
      </motion.header>

      
      

      {config.showPhotoSection && <div className="bb-lazy-section"><Suspense fallback={null}><PhotoGallery /></Suspense></div>}

      {/* Interactive Pop The Balloons Mini-Game */}
      <div className="bb-lazy-section"><Suspense fallback={null}><BalloonPopGame /></Suspense></div>

      {config.showCakeSection && (<section id="cake-section" className="relative z-20 px-4 pb-16 sm:pb-32 bb-lazy-section">
        <motion.div initial={{ opacity: 0, y: 100 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px" }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} className="text-center">
          <Suspense fallback={null}><CakeCutting /></Suspense>
        </motion.div>
      </section>)}

      {/* Interactive 3D Opening Envelope & Love Letter Section */}
      <section className="relative z-20 flex justify-center px-4 pb-32 pt-8 bb-lazy-section">
        <div className="max-w-4xl w-full">
          <Suspense fallback={null}><EnvelopeLetterScene /></Suspense>
        </div>
      </section>

      
      {config.interests?.some(i => i.toLowerCase().includes('car')) && (<div className="relative h-20 w-full overflow-hidden opacity-30 pointer-events-none mb-10">
          <motion.div animate={{ x: ["-100%", "200%"] }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} className="flex items-center gap-4 text-primary">
            <Car size={40}/>
            <div className="h-[2px] w-40 bg-gradient-to-r from-transparent via-primary to-transparent"/>
            <Trophy size={30}/>
          </motion.div>
          <motion.div animate={{ x: ["-150%", "250%"] }} transition={{ duration: 3, repeat: Infinity, ease: "linear", delay: 1 }} className="flex items-center gap-4 text-secondary mt-4">
            <Car size={32}/>
            <div className="h-[1px] w-60 bg-gradient-to-r from-transparent via-secondary to-transparent"/>
          </motion.div>
        </div>)}

      {config.showQuizSection && <div className="bb-lazy-section"><Suspense fallback={null}><BirthdayQuiz /></Suspense></div>}

      
      {/* Tinder-Style Wishes Deck */}
      <div className="bb-lazy-section"><Suspense fallback={null}><WishDeck /></Suspense></div>

      {config.showGiftSection && <section className="relative z-20 px-4 pb-20">
        <div className="max-w-6xl mx-auto">
          <motion.button type="button" onClick={openGift} whileHover={shouldAnimate ? { scale: 1.02 } : undefined} whileTap={{ scale: 0.98 }} transition={{ duration: 0.3 }} className="w-full rounded-[3rem] border border-white/10 bg-gradient-to-r from-primary/15 to-transparent p-8 text-left shadow-2xl backdrop-blur-sm sm:backdrop-blur-md hover:border-primary/40">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div>
                <p className="text-2xl md:text-3xl font-display font-black text-white">{t('gift.title')}</p>
                <p className="mt-3 text-sm md:text-base text-foreground/70 max-w-2xl leading-relaxed">
                  {t('gift.description')}
                </p>
              </div>
              <div className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 text-4xl text-white shadow-[0_15px_50px_rgba(0,0,0,0.4)]">
                🎁
              </div>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm text-white/75">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10">✨</span>
              {t('gift.yourCode')} <span className="font-semibold text-primary">{specialCode}</span>
            </div>
          </motion.button>
        </div>
      </section>}

      <AnimatePresence>
        {giftStage !== 'closed' && <Modal aria-label={t('gift.title')} onDismiss={() => setGiftStage('closed')}>
          {gift.dialogCanvas}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/95 ${isMobile ? "" : "backdrop-blur-md"} p-6`} onClick={() => setGiftStage('closed')}>
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ duration: 0.35 }} aria-live="polite" className="relative w-full max-w-3xl rounded-[2.5rem] border border-white/10 bg-black/90 p-6 sm:p-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] max-h-[calc(100vh-4rem)] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              {giftStage === 'party' ? (<div className="flex flex-col gap-6 text-center min-h-[42vh] justify-center">
                  <div className="text-6xl">🎂🎉✨</div>
                  <h3 className="text-4xl md:text-6xl font-black text-white">{t('gift.partyTitle')}</h3>
                  <p className="text-lg md:text-xl text-white/85 max-w-xl mx-auto leading-relaxed">
                    {t('gift.partyDescription')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                    {[
                    { icon: '🎶', label: t('gift.music') },
                    { icon: '🔥', label: t('gift.crowd') },
                    { icon: '✨', label: t('gift.mystery') }
                ].map((item) => (<div key={item.label} className="rounded-3xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
                        <span className="mr-2">{item.icon}</span>{item.label}
                      </div>))}
                  </div>
                  <div className="mx-auto inline-flex rounded-full bg-white/10 px-6 py-4 text-2xl font-semibold text-white shadow-[0_20px_60px_-30px_rgba(255,255,255,0.4)]">
                    {t('gift.partyMood')}
                  </div>
                </div>) : (<div className="flex flex-col gap-6 text-center">
                  <div className="text-5xl">🎉</div>
                  <h3 className="text-4xl md:text-6xl font-black text-white">{t('gift.revealTitle')}</h3>
                  <p className="text-lg md:text-xl text-foreground/70 max-w-2xl mx-auto">
                    {t('gift.revealDescription')}
                  </p>
                  <div className="mx-auto inline-flex rounded-full bg-primary/10 px-6 py-4 text-2xl font-semibold text-primary shadow-[0_20px_60px_-30px_rgba(255,255,255,0.4)]">
                    {specialCode}
                  </div>
                  <button type="button" onClick={() => { setGiftStage('closed'); fireConfetti(); }} className="mx-auto rounded-full bg-primary px-10 py-4 text-xl font-black text-primary-foreground transition-all hover:scale-105">
                    {t('gift.close')}
                  </button>
                </div>)}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 to-transparent"/>
            </motion.div>
          </motion.div>
        </Modal>}
      </AnimatePresence>

      
      {/* Interactive Celebration Buttons */}
      <section className="relative z-20 flex flex-wrap justify-center gap-4 sm:gap-6 px-4 pb-32">
        {[
            { label: isFrench ? "🎊 Canon !" : isBengali ? "🎊 কামান!" : isHindi ? "🎊 तोप!" : "🎊 Cannon!", color: primaryColor, action: fireCannon },
            { label: isFrench ? "🎈 Fête !" : isBengali ? "🎈 পার্টি!" : isHindi ? "🎈 पार्टी!" : "🎈 Party!", color: "hsl(45, 100%, 50%)", action: fireConfetti },
            { label: isFrench ? "💫 Amour !" : isBengali ? "💫 ভালোবাসা!" : isHindi ? "💫 प्यार!" : "💫 Love!", color: "hsl(200, 80%, 50%)", action: () => { for (let i = 0; i < 5; i++)
                    addTimer(addEmoji, i * 200); } },
            { label: isFrench ? "💌 Partager !" : isBengali ? "💌 শেয়ার!" : isHindi ? "💌 शेयर!" : "💌 Share!", color: "hsl(320, 85%, 55%)", action: () => setShareOpen(true) }
        ].map((btn, i) => (<motion.button key={i} whileHover={shouldAnimate ? { scale: 1.08, y: -4 } : undefined} whileTap={{ scale: 0.94 }} onClick={() => { btn.action(); addEmoji(); }} className="px-8 sm:px-12 py-4 sm:py-6 rounded-full text-lg sm:text-2xl font-black text-white shadow-2xl transition-all border border-white/20 will-change-transform" style={{
                background: `linear-gradient(135deg, ${btn.color}cc, ${btn.color}88)`,
                boxShadow: `0 15px 40px -10px ${btn.color}50, inset 0 1px 0 rgba(255,255,255,0.4)`
            }}>
            {btn.label}
          </motion.button>))}
      </section>

      {config.showHeartTreeSection && <div className="bb-lazy-section"><Suspense fallback={null}><HeartTree delay={500}/></Suspense></div>}
      
      {config.showVideoSection && <div className="bb-lazy-section"><Suspense fallback={null}><VideoGallery /></Suspense></div>}

      

      {config.showFinalSurprise && <div className="bb-lazy-section"><Suspense fallback={null}><FinalSurprise /></Suspense></div>}

      <footer className="relative z-20 text-center py-20 bg-gradient-to-t from-black/60 to-transparent w-full">
        <div className="flex items-center justify-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 text-xs sm:text-sm font-semibold tracking-wider transition-all duration-300 shadow-xl hover:scale-105"
          >
            <Share2 size={16} className="text-primary" />
            <span>{isFrench ? "Partager ou Créer une Surprise ✨" : isBengali ? "সারপ্রাইজ শেয়ার বা নতুন তৈরি করুন ✨" : isHindi ? "सरप्राइज शेयर करें या नया बनाएं ✨" : "Share Surprise or Create Yours ✨"}</span>
          </button>
        </div>
        <p className="text-white/75 text-sm tracking-[0.15em]">
          {isFrench ? "Avec amour de" : isBengali ? "ভালোবাসায়" : isHindi ? "प्यार से" : "With love from"}{' '}
          <span className="text-white/90 font-semibold">{senderName || 'Someone Special'}</span>
        </p>
        <p className="mt-2 text-white/70 text-[10px] tracking-[0.3em] uppercase">
          <a
            href="https://github.com/naborajs/birthday-bloom"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/70 hover:text-white transition-colors duration-300 underline underline-offset-4"
          >
            Birthday Bloom ✨
          </a>
        </p>
      </footer>

      {shareOpen && (
        <Suspense fallback={null}>
          <ShareCelebrationModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
        </Suspense>
      )}
    </div>);
};
