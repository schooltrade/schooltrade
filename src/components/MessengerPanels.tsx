import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ArrowRight, Ban, Camera, CheckCheck, Copy, Ear, Film, Image as ImageIcon, Info, Loader2, Maximize, MessageCircle, Mic, MoreVertical, Paperclip, Pause, PenSquare, Play, RotateCcw, Search, Send, Smile, Square, Trash2, Users, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { LinkifiedText } from '@/components/LinkifiedText';
import { matchesMessage, type DeleteScope } from '@/lib/messengerState';
import { MAX_VOICE_SECONDS, durationLabel, parseChatContent, photoProblem, previewText, videoProblem } from '@/lib/chatContent';
import { portableVoice } from '@/lib/audioRecording';
import { shouldConsumeVoice } from '@/lib/voicePlayback';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { STICKER_CATEGORIES, findSticker, type Sticker } from '@/lib/stickers';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export interface Conversation {
  id: string; kind: 'dm' | 'group'; title: string; avatar: string;
  lastAt: string; unread: number; subtitle?: string;
}
export interface MessengerMessage {
  id: string; sender_name: string; mine: boolean; content: string; created_at: string;
}
export interface VoiceState { consumed: boolean; listenedCount: number; recipientCount: number }
interface Props {
  conversations: Conversation[]; selected: Conversation | null; messages: MessengerMessage[];
  draft: string; sending: boolean; loading: boolean; connected: boolean; soundEnabled: boolean;
  uploading: boolean;
  onSelect: (id: string | null) => void; onNewChat: () => void; onNewGroup: () => void;
  onDraft: (draft: string) => void; onSend: () => void; onSticker: (id: string) => void;
  onPhoto: (file: File, caption: string, seconds: number) => Promise<boolean>;
  onVoice: (blob: Blob, seconds: number, once: boolean) => Promise<boolean>;
  onDeleteMessage: (messageId: string, scope: DeleteScope) => Promise<void>;
  canDeleteAny: boolean; onSound: () => void; onInfo: () => void;
  photoUrl: (path: string, force?: boolean) => Promise<string | null>;
  voiceStates: Record<string, VoiceState>;
  onConsumeVoice: (messageId: string, token: string) => Promise<boolean>;
  onBeginVoice: (messageId: string) => Promise<{ token: string; url: string }>;
}
const dateLabel = (date: string) => new Date(date).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = (date: string) => new Date(date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
const listTime = (date: string) => {
  const d = new Date(date);
  return d.toDateString() === new Date().toDateString() ? timeLabel(date) : d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
};

function Avatar({ value, group, size = 'h-12 w-12' }: { value: string; group?: boolean; size?: string }) {
  return <span aria-hidden className={`chat-avatar flex ${size} shrink-0 items-center justify-center rounded-full ${group ? 'bg-secondary text-2xl' : 'bg-primary/20 text-lg font-semibold text-primary'}`}>{value}</span>;
}

export function StickerView({ sticker, small }: { sticker: Sticker; small?: boolean }) {
  return <span style={{ ['--sticker-hue' as string]: sticker.hue }} className={`sticker-card flex flex-col items-center justify-center gap-1 rounded-[1.4rem] text-center font-bold ${small ? 'h-20 w-20 p-1 text-[10px]' : 'sticker-pop h-36 w-36 p-3 text-sm'}`}>
    <span className={small ? 'text-3xl' : 'text-6xl'}>{sticker.emoji}</span>
    <span className="leading-tight">{sticker.label}</span>
  </span>;
}

function useMediaUrl(path: string, photoUrl: Props['photoUrl'], disabled = false, force = false) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    if (disabled) { setUrl(null); setFailed(false); return () => { live = false; }; }
    setFailed(false);
    photoUrl(path, force || attempt > 0).then(u => {
      if (!live) return;
      if (u) setUrl(u); else setFailed(true);
    });
    return () => { live = false; };
  }, [path, photoUrl, attempt, disabled, force]);
  const refresh = () => { setUrl(null); setFailed(false); setAttempt(a => a + 1); };
  return { url, failed, refresh, attempt };
}

function MediaFailure({ children, onRetry }: { children: string; onRetry: () => void }) {
  return <div className="flex min-h-20 w-56 max-w-full flex-col items-center justify-center gap-2 rounded-md bg-muted p-3 text-center text-xs text-muted-foreground" role="alert">
    <span>{children}</span><Button type="button" size="sm" variant="outline" onClick={onRetry}><RotateCcw />נסו שוב</Button>
  </div>;
}

function ChatPhoto({ path, photoUrl, onOpen }: { path: string; photoUrl: Props['photoUrl']; onOpen: (url: string) => void }) {
  const { url, failed, refresh, attempt } = useMediaUrl(path, photoUrl);
  if (failed) return <MediaFailure onRetry={refresh}>לא ניתן לטעון את התמונה</MediaFailure>;
  if (!url) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  return <button type="button" onClick={() => onOpen(url)} aria-label="הגדלת תמונה" className="block overflow-hidden rounded-md">
    <img src={url} alt="תמונה שנשלחה בצ׳אט" loading="lazy" onError={() => { if (attempt === 0) refresh(); }} className="max-h-72 w-full max-w-[16rem] object-cover" />
  </button>;
}

function MediaProgress({ value, max, label, onSeek, disabled = false }: { value: number; max: number; label: string; onSeek: (value: number) => void; disabled?: boolean }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, value / max * 100)) : 0;
  return <input type="range" dir="ltr" min={0} max={max || 1} step={0.05} value={Math.min(value, max || 1)} disabled={disabled}
    aria-label={label} onChange={e => onSeek(Number(e.target.value))} className="media-progress min-w-0 flex-1" style={{ '--media-progress': `${percent}%` } as React.CSSProperties} />;
}

function ChatVideo({ path, photoUrl }: { path: string; photoUrl: Props['photoUrl'] }) {
  const { url, failed, refresh, attempt } = useMediaUrl(path, photoUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [error, setError] = useState('');
  const retry = () => { positionRef.current = videoRef.current?.currentTime || 0; setError(''); setLoading(true); refresh(); };
  const toggle = async () => {
    const video = videoRef.current; if (!video) return;
    try {
      if (video.paused) { if (video.ended) video.currentTime = 0; await video.play(); }
      else video.pause();
      setError('');
    } catch { setError('הניגון נחסם או שהפורמט אינו נתמך בדפדפן. נסו שוב.'); }
  };
  const toggleMute = () => { const video = videoRef.current; if (!video) return; video.muted = !video.muted; setMuted(video.muted); };
  const fullscreen = async () => {
    const video = videoRef.current; const shell = shellRef.current;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shell?.requestFullscreen) await shell.requestFullscreen();
      else if (video && 'webkitEnterFullscreen' in video) (video as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
    } catch { setError('המסך המלא אינו זמין כרגע בדפדפן הזה.'); }
  };
  if (failed) return <MediaFailure onRetry={retry}>לא ניתן לטעון את הסרטון. ייתכן שהקישור פג או שהפורמט אינו נתמך.</MediaFailure>;
  if (!url) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  return <div ref={shellRef} className="video-message w-full max-w-[18rem] overflow-hidden rounded-md bg-background" dir="ltr">
    <div className="relative">
      <video ref={videoRef} src={url} playsInline preload="metadata" aria-label="סרטון שנשלח בצ׳אט" className="max-h-80 w-full cursor-pointer"
        onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={e => { setCurrent(e.currentTarget.currentTime); positionRef.current = e.currentTarget.currentTime; }}
        onLoadedMetadata={e => { const v = e.currentTarget; setDuration(Number.isFinite(v.duration) ? v.duration : 0); if (positionRef.current > 0 && positionRef.current < v.duration) v.currentTime = positionRef.current; setLoading(false); }}
        onCanPlay={() => setLoading(false)} onWaiting={() => setLoading(true)}
        onError={() => { if (attempt === 0) retry(); else { setLoading(false); setError('הסרטון לא נטען. בדקו את החיבור ונסו שוב.'); } }} />
      {loading && !error && <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/35"><Loader2 className="h-8 w-8 animate-spin text-primary" /></span>}
      {!playing && !loading && !error && <button type="button" aria-label="ניגון הסרטון" onClick={toggle} className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-background/75 text-primary shadow-lg"><Play className="h-7 w-7 fill-current" /></button>}
    </div>
    <div className="flex items-center gap-1.5 bg-card p-2 text-card-foreground">
      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label={playing ? 'השהיית הסרטון' : 'ניגון הסרטון'} onClick={toggle}>{playing ? <Pause /> : <Play />}</Button>
      <MediaProgress value={current} max={duration} label="מיקום בסרטון" onSeek={v => { if (videoRef.current) videoRef.current.currentTime = v; setCurrent(v); }} />
      <span className="shrink-0 text-[10px] tabular-nums">{durationLabel(current)}</span>
      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label={muted ? 'ביטול השתקת הסרטון' : 'השתקת הסרטון'} title={muted ? 'ביטול השתקה' : 'השתקה'} onClick={toggleMute}>{muted ? <VolumeX /> : <Volume2 />}</Button>
      <input aria-label="עוצמת שמע בסרטון" title="עוצמת שמע" dir="ltr" type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={e => { const v = Number(e.target.value); if (videoRef.current) { videoRef.current.volume = v; videoRef.current.muted = v === 0; } setVolume(v); setMuted(v === 0); }} className="media-volume w-12" />
      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label="מסך מלא" onClick={fullscreen}><Maximize /></Button>
    </div>
    {error && <p role="alert" className="bg-destructive/15 p-2 text-center text-xs text-destructive" dir="rtl">{error} <button type="button" className="underline" onClick={retry}>נסו שוב</button></p>}
  </div>;
}

function ChatAudio({ messageId, path, seconds, once, mine, state, photoUrl, onConsume, onBegin }: {
  messageId: string; path: string; seconds: number; once: boolean; mine: boolean; state?: VoiceState;
  photoUrl: Props['photoUrl']; onConsume: Props['onConsumeVoice']; onBegin: Props['onBeginVoice'];
}) {
  const [localConsumed, setLocalConsumed] = useState(false);
  const waitingForState = once && !mine && !state;
  const consumed = once && !mine && (localConsumed || !!state?.consumed);
  const recipientOnce = once && !mine;
  const media = useMediaUrl(path, photoUrl, consumed || waitingForState || recipientOnce);
  const [reservation, setReservation] = useState<{ token: string; url: string } | null>(null);
  const reservationExpiresRef = useRef(0);
  const acquiringRef = useRef(false);
  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const { failed, refresh, attempt } = media;
  const url = recipientOnce ? reservation?.url : media.url;
  const audioRef = useRef<HTMLAudioElement>(null);
  const positionRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(seconds);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const [consuming, setConsuming] = useState(false);
  const retry = () => {
    positionRef.current = audioRef.current?.currentTime || 0; setError('');
    if (recipientOnce) {
      if (reservation && Date.now() < reservationExpiresRef.current) audioRef.current?.load();
      else { setReservation(null); positionRef.current = 0; startedRef.current = false; }
    }
    else refresh();
  };
  const toggle = async () => {
    const audio = audioRef.current; if (!audio || consumed || consuming || waitingForState || completedRef.current || acquiringRef.current) return;
    try {
      if (audio.paused) {
        setLoading(true);
        if (recipientOnce && !reservation) {
          acquiringRef.current = true;
          const lease = await onBegin(messageId);
          reservationExpiresRef.current = Date.now() + 150_000;
          flushSync(() => setReservation(lease));
        }
        if (audio.ended) audio.currentTime = 0;
        await audio.play();
      }
      else audio.pause();
      setError('');
    } catch { setLoading(false); setError('לא ניתן לנגן כרגע. ייתכן שההודעה פתוחה במכשיר אחר. נסו שוב לאחר שתי דקות וחצי.'); }
    finally { acquiringRef.current = false; }
  };
  const finish = async () => {
    setPlaying(false); setLoading(false);
    if (localConsumed || !shouldConsumeVoice(once, mine, startedRef.current, !!audioRef.current?.ended, completedRef.current)) return;
    completedRef.current = true;
    setConsuming(true);
    const ok = await onConsume(messageId, reservation?.token || '');
    setConsuming(false);
    if (ok) { setLocalConsumed(true); audioRef.current?.pause(); }
    else setError('ההאזנה הסתיימה, אך שמירת הסימון נכשלה. אשרו כדי לסיים.');
  };
  const confirmConsumption = async () => {
    setConsuming(true); const ok = await onConsume(messageId, reservation?.token || ''); setConsuming(false);
    if (ok) { setLocalConsumed(true); setError(''); }
  };
  const listened = once && mine && (state?.listenedCount || 0) > 0;
  return <div className={`voice-message w-64 max-w-full py-1 ${once ? 'voice-once' : ''}`}>
    <div className="flex items-center gap-2" dir="ltr">
      <audio ref={audioRef} src={consumed ? undefined : url || undefined} preload="metadata" aria-label={`הודעה קולית, ${durationLabel(seconds)}`}
        onPlay={() => setPlaying(true)} onPlaying={() => { startedRef.current = true; setPlaying(true); setLoading(false); }} onPause={() => setPlaying(false)} onEnded={finish}
        onTimeUpdate={e => { setCurrent(e.currentTarget.currentTime); positionRef.current = e.currentTarget.currentTime; }}
        onLoadedMetadata={e => { const a = e.currentTarget; if (Number.isFinite(a.duration)) setDuration(a.duration); if (positionRef.current > 0 && positionRef.current < a.duration) a.currentTime = positionRef.current; setLoading(false); }}
        onCanPlay={() => setLoading(false)} onWaiting={() => setLoading(true)}
        onError={() => { if (!consumed && !recipientOnce && attempt === 0) retry(); else if (!consumed) { setLoading(false); setError('ההקלטה לא נטענה. בדקו את החיבור ונסו שוב.'); } }} />
      <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0 rounded-full" disabled={consumed || consuming || waitingForState || (recipientOnce && completedRef.current) || (!recipientOnce && !url)} aria-label={consumed ? 'כבר האזנת להודעה' : waitingForState ? 'בודק סטטוס האזנה' : playing ? 'השהיית ההקלטה' : 'ניגון ההקלטה'} onClick={toggle}>
        {consuming || loading || waitingForState ? <Loader2 className="animate-spin" /> : consumed ? <CheckCheck /> : playing ? <Pause /> : <Play className="fill-current" />}
      </Button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className={`voice-waveform ${playing ? 'is-playing' : ''}`} aria-hidden>
          {[8, 13, 18, 10, 16, 21, 12, 18, 9, 15, 20, 11, 17, 13, 8, 16, 19, 10, 14, 8].map((height, index) => <i key={index} style={{ height, animationDelay: `${index * -45}ms` }} />)}
        </div>
        <div className="flex items-center gap-1.5">
          <MediaProgress value={current} max={duration || seconds} label="מיקום בהודעה הקולית" disabled={consumed || recipientOnce} onSeek={v => { if (audioRef.current) audioRef.current.currentTime = v; setCurrent(v); }} />
          <span className="shrink-0 text-[10px] tabular-nums">{durationLabel(current || seconds)}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] opacity-75" dir="rtl">
          {once ? <><Ear className="h-3.5 w-3.5" /><span>{consumed ? 'האזנה חד־פעמית · כבר האזנת' : listened ? 'האזנה חד־פעמית · נשמע' : 'האזנה חד־פעמית'}</span></> : <><Mic className="h-3.5 w-3.5" /><span>הודעה קולית</span></>}
          {once && mine && (state?.recipientCount || 1) > 1 && <span>· {state?.listenedCount || 0} מתוך {state?.recipientCount} האזינו</span>}
        </div>
      </div>
      <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0" disabled={consumed || !url} aria-label={muted ? 'ביטול השתקת ההקלטה' : 'השתקת ההקלטה'} title={muted ? 'ביטול השתקה' : 'השתקה'} onClick={() => { const a = audioRef.current; if (a) { a.muted = !a.muted; setMuted(a.muted); } }}>{muted ? <VolumeX /> : <Volume2 />}</Button>
    </div>
    {(failed || error) && !consumed && <p role="alert" className="mt-1 text-center text-xs text-destructive">{error || 'לא ניתן לטעון את ההקלטה.'} <button type="button" className="underline" onClick={error.includes('סימון') ? confirmConsumption : retry}>נסו שוב</button></p>}
  </div>;
}

export function MessengerPanels(props: Props) {
  const [search, setSearch] = useState('');
  const [conversationFilter, setConversationFilter] = useState<'all' | 'unread' | 'groups'>('all');
  const [messageSearch, setMessageSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [stickerTab, setStickerTab] = useState(STICKER_CATEGORIES[0].id);
  const [attachOpen, setAttachOpen] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ file: File; url: string; video: boolean; seconds: number } | null>(null);
  const [recording, setRecording] = useState<{ started: number; elapsed: number } | null>(null);
  const [voicePreview, setVoicePreview] = useState<{ blob: Blob; seconds: number; url: string } | null>(null);
  const [voiceOnce, setVoiceOnce] = useState(false);
  const [preparingVoice, setPreparingVoice] = useState(false);
  const recorderRef = useRef<{ rec: MediaRecorder; stream: MediaStream; chunks: Blob[]; cancel: boolean; timer: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; kind: string; scope: DeleteScope } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const videoRef = useRef<HTMLInputElement>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [lightbox, setLightbox] = useState<string | null>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => () => { if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.url); }, [pendingPhoto]);
  useEffect(() => () => { if (voicePreview) URL.revokeObjectURL(voicePreview.url); }, [voicePreview]);

  const conversations = props.conversations.filter(c => matchesMessage(c.title, search)
    && (conversationFilter === 'all' || (conversationFilter === 'unread' ? c.unread > 0 : c.kind === 'group')));
  const messages = props.messages.filter(m => matchesMessage(previewText(m.content), messageSearch));
  useEffect(() => {
    if (!messageSearch && !props.loading && nearBottomRef.current) endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }, [props.selected?.id, messages.length, messageSearch, props.loading]);
  useEffect(() => { nearBottomRef.current = true; }, [props.selected?.id]);
  const totalUnread = props.conversations.reduce((sum, c) => sum + c.unread, 0);
  const isGroup = props.selected?.kind === 'group';
  const select = (id: string | null) => { setMessageSearch(''); setSearchOpen(false); setStickersOpen(false); setAttachOpen(false); setVoicePreview(null); props.onSelect(id); };

  const pickFile = (file?: File) => {
    setAttachOpen(false);
    if (!file) return;
    const video = file.type.startsWith('video/');
    const problem = video ? videoProblem(file) : photoProblem(file);
    if (problem) { setPhotoError(problem); return; }
    setPhotoError(''); setPhotoCaption('');
    setPendingPhoto({ file, url: URL.createObjectURL(file), video, seconds: 0 });
  };
  const sendPhoto = async () => {
    if (!pendingPhoto || props.uploading) return;
    if (await props.onPhoto(pendingPhoto.file, photoCaption, pendingPhoto.seconds)) setPendingPhoto(null);
  };

  const stopRecording = (cancel: boolean) => {
    const r = recorderRef.current; if (!r) return;
    r.cancel = cancel; window.clearInterval(r.timer);
    if (r.rec.state !== 'inactive') r.rec.stop();
  };
  const startRecording = async () => {
    if (recorderRef.current || props.uploading || voicePreview) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setPhotoError('הדפדפן הזה לא תומך בהקלטה קולית'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setPhotoError('אין הרשאה למיקרופון. אפשרו גישה בהגדרות הדפדפן.'); return; }
    setPhotoError(''); setVoiceOnce(false);
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported?.(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const started = Date.now();
    const state = { rec, stream, chunks: [] as Blob[], cancel: false, timer: 0 };
    rec.ondataavailable = e => { if (e.data.size) state.chunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      recorderRef.current = null; setRecording(null);
      if (state.cancel) return;
      const seconds = Math.min(MAX_VOICE_SECONDS, (Date.now() - started) / 1000);
      setPreparingVoice(true);
      const blob = await portableVoice(new Blob(state.chunks, { type: rec.mimeType || type || 'audio/webm' }));
      setVoicePreview({ blob, seconds, url: URL.createObjectURL(blob) });
      setPreparingVoice(false);
    };
    state.timer = window.setInterval(() => {
      const elapsed = (Date.now() - started) / 1000;
      setRecording({ started, elapsed });
      if (elapsed >= MAX_VOICE_SECONDS) stopRecording(false);
    }, 250);
    recorderRef.current = state;
    rec.start(); setRecording({ started, elapsed: 0 });
  };
  const sendVoice = async () => {
    if (!voicePreview || props.uploading) return;
    if (await props.onVoice(voicePreview.blob, voicePreview.seconds, voiceOnce)) setVoicePreview(null);
  };
  useEffect(() => () => stopRecording(true), [props.selected?.id]);

  const animateDelete = async (id: string, kind: string, scope: DeleteScope) => {
    setDeleting({ id, kind, scope });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    await new Promise(resolve => window.setTimeout(resolve, reduced ? 0 : scope === 'everyone' ? 480 : 240));
    await props.onDeleteMessage(id, scope);
    setDeleting(null);
  };

  const conversationView = () => <div key={props.selected?.id || 'empty'} dir="rtl" className={`conversation-view min-h-0 min-w-0 flex-col md:relative md:flex ${props.selected ? 'fixed inset-0 z-50 flex h-[100dvh] md:z-auto md:h-auto' : 'hidden'}`}>
    {props.selected ? <>
      <header className="flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-3">
        <Button size="icon" variant="ghost" className="md:hidden" aria-label="חזרה לשיחות" onClick={() => select(null)}><ArrowRight /></Button>
        <button type="button" onClick={isGroup ? props.onInfo : undefined} className="flex min-w-0 flex-1 items-center gap-3 text-right" aria-label={isGroup ? 'פרטי הקבוצה' : undefined} disabled={!isGroup}>
          <Avatar value={props.selected.avatar} group={isGroup} size="h-10 w-10" />
          <span className="flex min-w-0 flex-col"><span className="truncate font-semibold">{props.selected.title}</span>{props.selected.subtitle && <span className="truncate text-xs text-muted-foreground">{props.selected.subtitle}</span>}</span>
        </button>
        <Button size="icon" variant="ghost" aria-label={searchOpen ? 'סגור חיפוש הודעות' : 'חיפוש בהודעות'} title="חיפוש בהודעות" onClick={() => { setSearchOpen(!searchOpen); setMessageSearch(''); }}>{searchOpen ? <X /> : <Search />}</Button>
        {isGroup && <Button size="icon" variant="ghost" aria-label="פרטי הקבוצה" title="פרטי הקבוצה" onClick={props.onInfo}><Info /></Button>}
      </header>
      {!props.connected && <p role="status" className="border-b border-border bg-muted px-4 py-2 text-center text-xs text-muted-foreground">העדכון החי מתחבר מחדש…</p>}
      {searchOpen && <div className="border-b border-border bg-card p-3"><Input autoFocus aria-label="חיפוש בהודעות" placeholder="חיפוש בהודעות" value={messageSearch} onChange={e => setMessageSearch(e.target.value)} /></div>}
      <div ref={logRef} onScroll={e => { const el = e.currentTarget; nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} role="log" aria-label="הודעות בשיחה" aria-live="polite" className="chat-wallpaper min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-10">
        {props.loading ? <div role="status" className="flex justify-center gap-2 py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />טוען הודעות…</div> : <>
          {messages.length === 0 && <p className="mx-auto mt-10 w-fit rounded-md bg-card/80 px-4 py-2 text-center text-sm text-muted-foreground">{messageSearch ? 'לא נמצאו הודעות' : 'אין הודעות עדיין — שלחו את הראשונה 👋'}</p>}
          {messages.map((message, index) => {
            const previous = messages[index - 1];
            const newDay = !previous || dateLabel(previous.created_at) !== dateLabel(message.created_at);
            const firstOfRun = newDay || previous.mine !== message.mine || previous.sender_name !== message.sender_name;
            const parsed = parseChatContent(message.content);
            const sticker = parsed.kind === 'sticker' ? findSticker(parsed.id) : undefined;
            const isDeleting = deleting?.id === message.id;
            const canDeleteEveryone = parsed.kind !== 'deleted' && (message.mine || props.canDeleteAny);
            const copyText = parsed.kind === 'text' ? parsed.text : (parsed.kind === 'image' || parsed.kind === 'video') ? parsed.caption : '';
            const actionMenu = <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" disabled={!!deleting} className="message-action-trigger" aria-label="פעולות להודעה" title="פעולות להודעה"><MoreVertical /></button>
              </DropdownMenuTrigger>
              <DropdownMenuContent style={{ direction: 'rtl' }} align={message.mine ? 'start' : 'end'} sideOffset={6} className="message-action-menu min-w-56">
                {copyText && <DropdownMenuItem className="min-h-11 gap-3" onSelect={() => { void navigator.clipboard?.writeText(copyText); }}>
                  <Copy className="h-4 w-4" /><span>העתקת טקסט</span>
                </DropdownMenuItem>}
                <DropdownMenuItem className="min-h-11 gap-3" disabled={!!deleting} onSelect={() => { void animateDelete(message.id, parsed.kind, 'me'); }}>
                  <Trash2 className="h-4 w-4" /><span>מחיקה אצלי</span>
                </DropdownMenuItem>
                {canDeleteEveryone && <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="min-h-11 gap-3 text-destructive focus:text-destructive" disabled={!!deleting} onSelect={() => setConfirmDelete(message.id)}>
                    <Trash2 className="h-4 w-4" /><span>מחיקה אצל כולם</span>
                  </DropdownMenuItem>
                </>}
              </DropdownMenuContent>
            </DropdownMenu>;
            const meta = <span className="message-meta mt-1 flex items-center justify-end gap-1 text-[11px] opacity-70">{actionMenu}<time dateTime={message.created_at}>{timeLabel(message.created_at)}</time>{message.mine && <CheckCheck className="h-3.5 w-3.5" aria-label="נשלח" />}</span>;
            return <div key={message.id} className="bubble-enter message-enter" data-message-id={message.id}>
              {newDay && <div className="chat-day-divider my-4 text-center"><span className="rounded-md bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">{dateLabel(message.created_at)}</span></div>}
              <div className={`message-row flex ${message.mine ? 'justify-end' : 'justify-start'} ${firstOfRun ? 'mt-2' : 'mt-0.5'}`} dir="ltr">
                {sticker ? <div dir="rtl" className="flex flex-col items-end">
                  {isGroup && !message.mine && firstOfRun && <span className="mb-1 text-xs font-semibold chat-accent">{message.sender_name}</span>}
                  <StickerView sticker={sticker} />{meta}
                </div> : <article dir="rtl" data-deleted={parsed.kind === 'deleted'} className={`bubble ${message.mine ? 'bubble-out' : 'bubble-in'} ${firstOfRun ? 'bubble-tail' : ''} ${isDeleting ? 'bubble-deleting' : ''} ${parsed.kind === 'deleted' ? 'bubble-deleted' : ''} max-w-[85%] px-2.5 py-1.5 md:max-w-[65%]`}>
                  {isDeleting && <span aria-hidden className="delete-flight">{deleting.kind === 'audio' ? <Mic /> : <Trash2 />}</span>}
                  {isGroup && !message.mine && firstOfRun && <p className="mb-0.5 text-xs font-semibold chat-accent">{message.sender_name}</p>}
                  {parsed.kind === 'deleted' ? <p className="flex items-center gap-2 py-1 text-sm italic opacity-75"><Ban className="h-4 w-4 shrink-0" />הודעה זו נמחקה</p>
                  : parsed.kind === 'image' ? <div className="chat-media-layout">
                    <ChatPhoto path={parsed.path} photoUrl={props.photoUrl} onOpen={setLightbox} />
                    {parsed.caption && <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]"><LinkifiedText text={parsed.caption} /></p>}
                  </div> : parsed.kind === 'video' ? <div className="chat-media-layout">
                    <ChatVideo path={parsed.path} photoUrl={props.photoUrl} />
                    {parsed.caption && <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]"><LinkifiedText text={parsed.caption} /></p>}
                  </div> : parsed.kind === 'audio' ? <ChatAudio messageId={message.id} path={parsed.path} seconds={parsed.seconds} once={parsed.once} mine={message.mine} state={props.voiceStates[message.id]} photoUrl={props.photoUrl} onConsume={props.onConsumeVoice} onBegin={props.onBeginVoice} />
                  : <p className="whitespace-pre-wrap break-words text-[15px] leading-6 [overflow-wrap:anywhere]"><LinkifiedText text={parsed.kind === 'text' ? parsed.text : 'מדבקה'} /></p>}
                  {meta}
                </article>}
              </div>
            </div>;
          })}
          <div ref={endRef} />
        </>}
      </div>
      {stickersOpen && <div className="max-h-72 shrink-0 border-t border-border bg-card" role="dialog" aria-label="מדבקות">
        <div className="flex gap-1 overflow-x-auto border-b border-border p-2" role="tablist">
          {STICKER_CATEGORIES.map(c => <Button key={c.id} size="sm" role="tab" aria-selected={stickerTab === c.id} variant={stickerTab === c.id ? 'secondary' : 'ghost'} onClick={() => setStickerTab(c.id)}>{c.name}</Button>)}
        </div>
        <div className="grid max-h-56 grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2 overflow-y-auto p-3">
          {STICKER_CATEGORIES.find(c => c.id === stickerTab)!.stickers.map(s => <button key={s.id} type="button" aria-label={`שליחת מדבקה: ${s.label}`} className="flex justify-center rounded-xl p-1 hover:bg-secondary" disabled={props.sending} onClick={() => { setStickersOpen(false); props.onSticker(s.id); }}><StickerView sticker={s} small /></button>)}
        </div>
      </div>}
      {photoError && <p role="alert" className="shrink-0 bg-destructive/15 px-4 py-2 text-center text-sm text-destructive">{photoError}</p>}
      <form className="relative flex shrink-0 items-end gap-2 bg-card p-2 pb-[max(8px,env(safe-area-inset-bottom))] md:p-3" onSubmit={e => { e.preventDefault(); if (voicePreview) sendVoice(); else if (!stickersOpen && !attachOpen && !recording) props.onSend(); }}>
        {recording ? <div role="status" className="recording-panel flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-3xl bg-background px-3">
          <span className="recording-bars flex h-5 items-center gap-0.5" aria-hidden><i /><i /><i /><i /></span>
          <span className="font-mono text-sm tabular-nums">{durationLabel(recording.elapsed)}</span>
          <button type="button" aria-pressed={voiceOnce} onClick={() => setVoiceOnce(v => !v)} className={`voice-mode-toggle ${voiceOnce ? 'voice-mode-active' : ''}`}><Ear />חד־פעמית</button>
          <span className="hidden flex-1 truncate text-sm text-muted-foreground sm:inline">מקליט…</span>
          <Button type="button" size="icon" variant="ghost" className="rounded-full" aria-label="ביטול הקלטה" onClick={() => stopRecording(true)}><Trash2 /></Button>
        </div> : voicePreview ? <div className="voice-preview-panel flex min-h-12 min-w-0 flex-1 items-center gap-1 rounded-3xl bg-background px-2">
          <audio src={voicePreview.url} controls preload="metadata" aria-label="תצוגה מקדימה של ההקלטה" className="h-9 min-w-0 flex-1" />
          <button type="button" aria-pressed={voiceOnce} onClick={() => setVoiceOnce(v => !v)} className={`voice-mode-toggle ${voiceOnce ? 'voice-mode-active' : ''}`}><Ear />חד־פעמית</button>
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="מחיקת ההקלטה" disabled={props.uploading} onClick={() => setVoicePreview(null)}><Trash2 /></Button>
        </div> : preparingVoice ? <div role="status" className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-3xl bg-background px-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />מכין את ההקלטה…</div> :
        <div className="flex min-w-0 flex-1 items-end gap-1 rounded-3xl bg-background px-1.5 py-1">
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="מדבקות" aria-pressed={stickersOpen} onClick={() => { setStickersOpen(!stickersOpen); setAttachOpen(false); }}><Smile /></Button>
          <Textarea aria-label="הודעה" placeholder="הודעה" rows={1} className="max-h-36 min-h-10 resize-none border-0 bg-transparent px-1 py-2.5 focus-visible:ring-0 focus-visible:ring-offset-0" value={props.draft} onChange={e => props.onDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(min-width: 768px)').matches) { e.preventDefault(); props.onSend(); } }} />
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="צירוף תמונה או סרטון" aria-expanded={attachOpen} onClick={() => { setAttachOpen(!attachOpen); setStickersOpen(false); }}><Paperclip /></Button>
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="מצלמה" onClick={() => cameraRef.current?.click()}><Camera /></Button>
        </div>}
        {recording ? <Button type="button" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full hover:opacity-90" aria-label="סיום הקלטה" title="סיום הקלטה" onClick={() => stopRecording(false)}><Square /></Button>
        : voicePreview ? <Button type="button" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full hover:opacity-90" aria-label="שליחת הודעה קולית" disabled={props.uploading} onClick={sendVoice}>{props.uploading ? <Loader2 className="animate-spin" /> : <Send />}</Button>
        : preparingVoice ? <Button type="button" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full" disabled aria-label="מכין הקלטה"><Loader2 className="animate-spin" /></Button>
        : props.draft.trim() || props.sending ? <Button type="submit" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full hover:opacity-90" aria-label="שלח הודעה" title="שלח הודעה" disabled={props.sending || !props.draft.trim()}>{props.sending ? <Loader2 className="animate-spin" /> : <Send />}</Button>
        : <Button type="button" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full hover:opacity-90" aria-label="הקלטת הודעה קולית" title="הקלטת הודעה קולית" disabled={props.uploading} onClick={startRecording}>{props.uploading ? <Loader2 className="animate-spin" /> : <Mic />}</Button>}
        {attachOpen && <div className="absolute bottom-full left-16 mb-2 flex flex-col gap-1 rounded-xl border border-border bg-popover p-2 shadow-lg">
          <Button type="button" variant="ghost" className="justify-start" onClick={() => galleryRef.current?.click()}><ImageIcon />גלריה</Button>
          <Button type="button" variant="ghost" className="justify-start" onClick={() => videoRef.current?.click()}><Film />סרטון</Button>
          <Button type="button" variant="ghost" className="justify-start" onClick={() => cameraRef.current?.click()}><Camera />מצלמה</Button>
        </div>}
        <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" aria-hidden tabIndex={-1} onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" aria-hidden tabIndex={-1} onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" aria-hidden tabIndex={-1} onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
      </form>
    </> : <div className="chat-wallpaper flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><MessageCircle className="h-16 w-16 chat-accent" /><h3 className="text-xl text-foreground">הצ׳אטים של סקולטרייד</h3><p className="text-sm">שלחו הודעות, תמונות, סרטונים, הקלטות ומדבקות לחברים ולקבוצות</p></div>}
  </div>;

  return (
    <section aria-label="צ׳אטים" className="grid h-[min(780px,calc(100dvh-180px))] min-h-[480px] w-full min-w-0 overflow-hidden rounded-lg border border-border bg-card md:grid-cols-[330px_minmax(0,1fr)] lg:grid-cols-[370px_minmax(0,1fr)]" dir="ltr">
      <aside dir="rtl" className={`min-h-0 min-w-0 flex-col border-border bg-card md:flex md:border-r ${props.selected ? 'hidden' : 'flex'}`}>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2"><h2 className="text-xl font-bold motion-reduce:animate-none">צ׳אטים</h2>{totalUnread > 0 && <span className="bg-chat-accent rounded-full px-2 py-0.5 text-xs font-bold">{totalUnread}</span>}</div>
          <div className="flex shrink-0 gap-1">
            <Button size="icon" variant="ghost" aria-label={props.soundEnabled ? 'כבה צלילים' : 'הפעל צלילים'} title={props.soundEnabled ? 'כבה צלילים' : 'הפעל צלילים'} onClick={props.onSound}>{props.soundEnabled ? <Volume2 /> : <VolumeX />}</Button>
            <Button size="icon" variant="ghost" aria-label="קבוצה חדשה" title="קבוצה חדשה" onClick={props.onNewGroup}><Users /></Button>
            <Button size="icon" variant="ghost" aria-label="שיחה חדשה" title="שיחה חדשה" onClick={props.onNewChat}><PenSquare /></Button>
          </div>
        </header>
        <div className="relative mx-3 mb-2"><Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="חיפוש שיחות" placeholder="חיפוש" className="rounded-full border-0 bg-background pr-10" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="conversation-filters mx-3 mb-2 flex gap-1 rounded-full bg-background p-1" role="tablist" aria-label="סינון שיחות">
          {([['all', 'הכל'], ['unread', 'לא נקראו'], ['groups', 'קבוצות']] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={conversationFilter === value} className="conversation-filter" onClick={() => setConversationFilter(value)}>{label}</button>)}
        </div>
        <div className="conversation-list min-h-0 flex-1 overflow-y-auto">
          {conversations.length === 0 && <div className="flex flex-col items-center gap-3 px-5 py-16 text-muted-foreground"><MessageCircle className="h-10 w-10" /><p>{search ? 'לא נמצאו שיחות' : 'אין שיחות עדיין'}</p>{!search && <div className="flex gap-2"><Button variant="outline" onClick={props.onNewChat}>שיחה חדשה</Button><Button variant="outline" onClick={props.onNewGroup}>קבוצה חדשה</Button></div>}</div>}
          {conversations.map(c => <button type="button" key={c.id} onClick={() => select(c.id)} aria-label={`פתח שיחה עם ${c.title}`} aria-pressed={props.selected?.id === c.id} className={`conversation-item flex h-[76px] w-full items-center gap-3 px-3 text-right transition-colors hover:bg-secondary ${props.selected?.id === c.id ? 'bg-secondary' : ''}`}>
            <Avatar value={c.avatar} group={c.kind === 'group'} />
            <span className="flex h-full min-w-0 flex-1 flex-col justify-center gap-0.5 border-b border-border/60">
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-semibold">{c.title}</span><span className={`shrink-0 text-xs ${c.unread ? 'chat-accent font-semibold' : 'text-muted-foreground'}`}>{listTime(c.lastAt)}</span></span>
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{c.subtitle || (c.kind === 'group' ? 'קבוצה' : 'שיחה פרטית')}</span>{c.unread > 0 && <span className="unread-pill bg-chat-accent min-w-5 rounded-full px-1.5 text-center text-xs font-bold leading-5">{c.unread}</span>}</span>
            </span>
          </button>)}
        </div>
      </aside>
      {mobile && props.selected ? createPortal(conversationView(), document.body) : conversationView()}
      <Dialog open={!!pendingPhoto} onOpenChange={open => { if (!open && !props.uploading) setPendingPhoto(null); }}>
        <DialogContent dir="rtl" className="w-[calc(100%-2rem)] max-w-lg">
          <DialogTitle className="text-right">{pendingPhoto?.video ? 'שליחת סרטון' : 'שליחת תמונה'}</DialogTitle>
          {pendingPhoto?.video && <video src={pendingPhoto.url} controls playsInline aria-label="תצוגה מקדימה של הסרטון" className="max-h-[55dvh] w-full rounded-md bg-background" onLoadedMetadata={e => { const d = e.currentTarget.duration; setPendingPhoto(p => p ? { ...p, seconds: Number.isFinite(d) ? d : 0 } : p); }} />}
          {pendingPhoto && !pendingPhoto.video && <img src={pendingPhoto.url} alt="תצוגה מקדימה של התמונה" className="max-h-[55dvh] w-full rounded-md object-contain" />}
          <Input aria-label="כיתוב" placeholder="הוספת כיתוב (לא חובה)" value={photoCaption} maxLength={500} onChange={e => setPhotoCaption(e.target.value)} disabled={props.uploading} />
          {props.uploading && <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{pendingPhoto?.video ? 'מעלה את הסרטון…' : 'מעלה את התמונה…'}<span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full w-1/2 animate-pulse rounded-full bg-chat-accent" /></span></div>}
          <div className="flex justify-start gap-2">
            <Button onClick={sendPhoto} disabled={props.uploading} className="bg-chat-accent hover:opacity-90"><Send />שליחה</Button>
            <Button variant="outline" onClick={() => setPendingPhoto(null)} disabled={props.uploading}>ביטול</Button>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!confirmDelete} onOpenChange={open => { if (!open) setConfirmDelete(null); }}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader><AlertDialogTitle className="text-right">למחוק את ההודעה אצל כולם?</AlertDialogTitle>
            <AlertDialogDescription className="text-right">במקום ההודעה יוצג סימון מחיקה אצל כל המשתתפים. מדיה מקושרת תימחק לצמיתות אם אין הודעה אחרת שמשתמשת בה. לא ניתן לשחזר את הפעולה.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { const id = confirmDelete; const message = props.messages.find(m => m.id === id); setConfirmDelete(null); if (id && message) void animateDelete(id, parseChatContent(message.content).kind, 'everyone'); }}>מחיקה אצל כולם</AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={!!lightbox} onOpenChange={open => { if (!open) setLightbox(null); }}>
        <DialogContent className="w-[calc(100%-1rem)] max-w-4xl border-0 bg-background p-2">
          <DialogTitle className="sr-only">תמונה מוגדלת</DialogTitle>
          {lightbox && <img src={lightbox} alt="תמונה מוגדלת" className="max-h-[85dvh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
