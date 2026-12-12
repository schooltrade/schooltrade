import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Camera, CheckCheck, Film, Mic, Square, Trash2, Image as ImageIcon, Info, Loader2, MessageCircle, Paperclip, PenSquare, Search, Send, Smile, Users, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { LinkifiedText } from '@/components/LinkifiedText';
import { matchesMessage } from '@/lib/messengerState';
import { MAX_VOICE_SECONDS, durationLabel, isMedia, parseChatContent, photoProblem, previewText, videoProblem } from '@/lib/chatContent';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { STICKER_CATEGORIES, findSticker, type Sticker } from '@/lib/stickers';

export interface Conversation {
  id: string; kind: 'dm' | 'group'; title: string; avatar: string;
  lastAt: string; unread: number; subtitle?: string;
}
export interface MessengerMessage {
  id: string; sender_name: string; mine: boolean; content: string; created_at: string;
}
interface Props {
  conversations: Conversation[]; selected: Conversation | null; messages: MessengerMessage[];
  draft: string; sending: boolean; loading: boolean; connected: boolean; soundEnabled: boolean;
  uploading: boolean;
  onSelect: (id: string | null) => void; onNewChat: () => void; onNewGroup: () => void;
  onDraft: (draft: string) => void; onSend: () => void; onSticker: (id: string) => void;
  onPhoto: (file: File, caption: string, seconds: number) => Promise<boolean>;
  onVoice: (blob: Blob, seconds: number) => Promise<boolean>; onDeleteMedia: (messageId: string) => Promise<void>; onSound: () => void; onInfo: () => void;
  photoUrl: (path: string) => Promise<string | null>;
}
const dateLabel = (date: string) => new Date(date).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = (date: string) => new Date(date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
const listTime = (date: string) => {
  const d = new Date(date);
  return d.toDateString() === new Date().toDateString() ? timeLabel(date) : d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
};

function Avatar({ value, group, size = 'h-12 w-12' }: { value: string; group?: boolean; size?: string }) {
  return <span aria-hidden className={`flex ${size} shrink-0 items-center justify-center rounded-full ${group ? 'bg-secondary text-2xl' : 'bg-primary/20 text-lg font-semibold text-primary'}`}>{value}</span>;
}

export function StickerView({ sticker, small }: { sticker: Sticker; small?: boolean }) {
  return <span style={{ ['--sticker-hue' as string]: sticker.hue }} className={`sticker-card flex flex-col items-center justify-center gap-1 rounded-[1.4rem] text-center font-bold ${small ? 'h-20 w-20 p-1 text-[10px]' : 'sticker-pop h-36 w-36 p-3 text-sm'}`}>
    <span className={small ? 'text-3xl' : 'text-6xl'}>{sticker.emoji}</span>
    <span className="leading-tight">{sticker.label}</span>
  </span>;
}

function ChatPhoto({ path, photoUrl, onOpen }: { path: string; photoUrl: Props['photoUrl']; onOpen: (url: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; photoUrl(path).then(u => { if (!live) return; if (u) setUrl(u); else setFailed(true); }); return () => { live = false; }; }, [path, photoUrl]);
  if (failed) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">לא ניתן לטעון את התמונה</div>;
  if (!url) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  return <button type="button" onClick={() => onOpen(url)} aria-label="הגדלת תמונה" className="block overflow-hidden rounded-md"><img src={url} alt="תמונה שנשלחה בצ׳אט" loading="lazy" className="max-h-72 w-full max-w-[16rem] object-cover" /></button>;
}

function useMediaUrl(path: string, photoUrl: Props['photoUrl']) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; photoUrl(path).then(u => { if (!live) return; if (u) setUrl(u); else setFailed(true); }); return () => { live = false; }; }, [path, photoUrl]);
  return { url, failed };
}
function ChatVideo({ path, photoUrl }: { path: string; photoUrl: Props['photoUrl'] }) {
  const { url, failed } = useMediaUrl(path, photoUrl);
  if (failed) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">לא ניתן לטעון את הסרטון</div>;
  if (!url) return <div className="flex h-40 w-56 items-center justify-center rounded-md bg-muted"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  return <video src={url} controls playsInline preload="metadata" aria-label="סרטון שנשלח בצ׳אט" className="max-h-80 w-full max-w-[18rem] rounded-md bg-black" />;
}
function ChatAudio({ path, seconds, photoUrl }: { path: string; seconds: number; photoUrl: Props['photoUrl'] }) {
  const { url, failed } = useMediaUrl(path, photoUrl);
  return <div className="flex w-64 max-w-full items-center gap-2 py-1">
    <Mic className="h-5 w-5 shrink-0 chat-accent" aria-hidden />
    {failed ? <span className="text-xs text-muted-foreground">לא ניתן לטעון את ההקלטה</span>
      : url ? <audio src={url} controls preload="metadata" aria-label={`הודעה קולית, ${durationLabel(seconds)}`} className="h-9 min-w-0 flex-1" />
      : <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
    <span className="shrink-0 text-xs opacity-70">{durationLabel(seconds)}</span>
  </div>;
}

export function MessengerPanels(props: Props) {
  const [search, setSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [stickerTab, setStickerTab] = useState(STICKER_CATEGORIES[0].id);
  const [attachOpen, setAttachOpen] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ file: File; url: string; video: boolean; seconds: number } | null>(null);
  const [recording, setRecording] = useState<{ started: number; elapsed: number } | null>(null);
  const recorderRef = useRef<{ rec: MediaRecorder; stream: MediaStream; chunks: Blob[]; cancel: boolean; timer: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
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

  const conversations = props.conversations.filter(c => matchesMessage(c.title, search));
  const messages = props.messages.filter(m => matchesMessage(previewText(m.content), messageSearch));
  const totalUnread = props.conversations.reduce((sum, c) => sum + c.unread, 0);
  const isGroup = props.selected?.kind === 'group';
  const select = (id: string | null) => { setMessageSearch(''); setSearchOpen(false); setStickersOpen(false); setAttachOpen(false); props.onSelect(id); };

  const pickFile = (file?: File) => {
    setAttachOpen(false);
    if (!file) return;
    const video = file.type.startsWith('video/');
    const problem = video ? videoProblem(file) : photoProblem(file);
    if (problem) { setPhotoError(problem); return; }
    setPhotoError('');
    setPhotoCaption('');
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
    if (recorderRef.current || props.uploading) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setPhotoError('הדפדפן הזה לא תומך בהקלטה קולית'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setPhotoError('אין הרשאה למיקרופון. אפשרו גישה בהגדרות הדפדפן.'); return; }
    setPhotoError('');
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported?.(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const started = Date.now();
    const state = { rec, stream, chunks: [] as Blob[], cancel: false, timer: 0 };
    rec.ondataavailable = e => { if (e.data.size) state.chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      recorderRef.current = null; setRecording(null);
      if (state.cancel) return;
      const seconds = Math.min(MAX_VOICE_SECONDS, (Date.now() - started) / 1000);
      props.onVoice(new Blob(state.chunks, { type: rec.mimeType || type || 'audio/webm' }), seconds);
    };
    state.timer = window.setInterval(() => {
      const elapsed = (Date.now() - started) / 1000;
      setRecording({ started, elapsed });
      if (elapsed >= MAX_VOICE_SECONDS) stopRecording(false);
    }, 250);
    recorderRef.current = state;
    rec.start();
    setRecording({ started, elapsed: 0 });
  };
  useEffect(() => () => stopRecording(true), [props.selected?.id]);

  const conversationView = () => <div dir="rtl" className={`min-h-0 min-w-0 flex-col md:relative md:flex ${props.selected ? 'fixed inset-0 z-50 flex h-[100dvh] md:z-auto md:h-auto' : 'hidden'}`}>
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
      <div role="log" aria-label="הודעות בשיחה" aria-live="polite" className="chat-wallpaper min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-10">
        {props.loading ? <div role="status" className="flex justify-center gap-2 py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />טוען הודעות…</div> : <>
          {messages.length === 0 && <p className="mx-auto mt-10 w-fit rounded-md bg-card/80 px-4 py-2 text-center text-sm text-muted-foreground">{messageSearch ? 'לא נמצאו הודעות' : 'אין הודעות עדיין — שלחו את הראשונה 👋'}</p>}
          {messages.map((message, index) => {
            const previous = messages[index - 1];
            const newDay = !previous || dateLabel(previous.created_at) !== dateLabel(message.created_at);
            const firstOfRun = newDay || previous.mine !== message.mine || previous.sender_name !== message.sender_name;
            const parsed = parseChatContent(message.content);
            const sticker = parsed.kind === 'sticker' ? findSticker(parsed.id) : undefined;
            const meta = <span className="mt-1 flex items-center justify-end gap-1 text-[11px] opacity-70"><time dateTime={message.created_at}>{timeLabel(message.created_at)}</time>{message.mine && <CheckCheck className="h-3.5 w-3.5" aria-label="נשלח" />}</span>;
            return <div key={message.id} className="bubble-enter">
              {newDay && <div className="my-4 text-center"><span className="rounded-md bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">{dateLabel(message.created_at)}</span></div>}
              <div className={`flex ${message.mine ? 'justify-end' : 'justify-start'} ${firstOfRun ? 'mt-2' : 'mt-0.5'}`} dir="ltr">
                {sticker ? <div dir="rtl" className="flex flex-col items-end">
                  {isGroup && !message.mine && firstOfRun && <span className="mb-1 text-xs font-semibold chat-accent">{message.sender_name}</span>}
                  <StickerView sticker={sticker} />{meta}
                </div> : <article dir="rtl" className={`bubble ${message.mine ? 'bubble-out' : 'bubble-in'} ${firstOfRun ? 'bubble-tail' : ''} max-w-[85%] px-2.5 py-1.5 md:max-w-[65%]`}>
                  {isGroup && !message.mine && firstOfRun && <p className="mb-0.5 text-xs font-semibold chat-accent">{message.sender_name}</p>}
                  {parsed.kind === 'image' ? <>
                    <ChatPhoto path={parsed.path} photoUrl={props.photoUrl} onOpen={setLightbox} />
                    {parsed.caption && <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]"><LinkifiedText text={parsed.caption} /></p>}
                  </> : parsed.kind === 'video' ? <>
                    <ChatVideo path={parsed.path} photoUrl={props.photoUrl} />
                    {parsed.caption && <p className="mt-1 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]"><LinkifiedText text={parsed.caption} /></p>}
                  </> : parsed.kind === 'audio' ? <ChatAudio path={parsed.path} seconds={parsed.seconds} photoUrl={props.photoUrl} />
                  : <p className="whitespace-pre-wrap break-words text-[15px] leading-6 [overflow-wrap:anywhere]"><LinkifiedText text={parsed.kind === 'text' ? parsed.text : 'מדבקה'} /></p>}
                  {message.mine && isMedia(parsed) ? <div className="flex items-center justify-between gap-2">
                    <button type="button" onClick={() => setConfirmDelete(message.id)} aria-label="מחיקת המדיה לכולם" title="מחיקה לכולם" className="mt-1 rounded p-0.5 opacity-60 hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>{meta}
                  </div> : meta}
                </article>}
              </div>
            </div>;
          })}
          <div ref={node => { if (node && !messageSearch) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }} />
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
      <form className="relative flex shrink-0 items-end gap-2 bg-card p-2 pb-[max(8px,env(safe-area-inset-bottom))] md:p-3" onSubmit={e => { e.preventDefault(); if (!stickersOpen && !attachOpen) props.onSend(); }}>
        {recording ? <div role="status" className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-3xl bg-background px-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-destructive" aria-hidden />
          <span className="font-mono text-sm">{durationLabel(recording.elapsed)}</span>
          <span className="flex-1 truncate text-sm text-muted-foreground">מקליט… (עד 2 דקות)</span>
          <Button type="button" size="icon" variant="ghost" className="rounded-full" aria-label="ביטול הקלטה" onClick={() => stopRecording(true)}><Trash2 /></Button>
        </div> :
        <div className="flex min-w-0 flex-1 items-end gap-1 rounded-3xl bg-background px-1.5 py-1">
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="מדבקות" aria-pressed={stickersOpen} onClick={() => { setStickersOpen(!stickersOpen); setAttachOpen(false); }}><Smile /></Button>
          <Textarea aria-label="הודעה" placeholder="הודעה" rows={1} className="max-h-36 min-h-10 resize-none border-0 bg-transparent px-1 py-2.5 focus-visible:ring-0 focus-visible:ring-offset-0" value={props.draft} onChange={e => props.onDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(min-width: 768px)').matches) { e.preventDefault(); props.onSend(); } }} />
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="צירוף תמונה או סרטון" aria-expanded={attachOpen} onClick={() => { setAttachOpen(!attachOpen); setStickersOpen(false); }}><Paperclip /></Button>
          <Button type="button" size="icon" variant="ghost" className="shrink-0 rounded-full" aria-label="מצלמה" onClick={() => cameraRef.current?.click()}><Camera /></Button>
        </div>}
        {recording ? <Button type="button" size="icon" className="bg-chat-accent h-12 w-12 shrink-0 rounded-full hover:opacity-90" aria-label="שליחת הודעה קולית" title="שליחת הודעה קולית" onClick={() => stopRecording(false)}><Send /></Button>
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
        <div className="min-h-0 flex-1 overflow-y-auto">
          {conversations.length === 0 && <div className="flex flex-col items-center gap-3 px-5 py-16 text-muted-foreground"><MessageCircle className="h-10 w-10" /><p>{search ? 'לא נמצאו שיחות' : 'אין שיחות עדיין'}</p>{!search && <div className="flex gap-2"><Button variant="outline" onClick={props.onNewChat}>שיחה חדשה</Button><Button variant="outline" onClick={props.onNewGroup}>קבוצה חדשה</Button></div>}</div>}
          {conversations.map(c => <button type="button" key={c.id} onClick={() => select(c.id)} aria-label={`פתח שיחה עם ${c.title}`} aria-pressed={props.selected?.id === c.id} className={`flex h-[72px] w-full items-center gap-3 px-3 text-right transition-colors hover:bg-secondary ${props.selected?.id === c.id ? 'bg-secondary' : ''}`}>
            <Avatar value={c.avatar} group={c.kind === 'group'} />
            <span className="flex h-full min-w-0 flex-1 flex-col justify-center gap-0.5 border-b border-border/60">
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-semibold">{c.title}</span><span className={`shrink-0 text-xs ${c.unread ? 'chat-accent font-semibold' : 'text-muted-foreground'}`}>{listTime(c.lastAt)}</span></span>
              <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{c.subtitle || (c.kind === 'group' ? 'קבוצה' : 'שיחה פרטית')}</span>{c.unread > 0 && <span className="bg-chat-accent min-w-5 rounded-full px-1.5 text-center text-xs font-bold leading-5">{c.unread}</span>}</span>
            </span>
          </button>)}
        </div>
      </aside>
      {mobile && props.selected ? createPortal(conversationView(), document.body) : conversationView()}
      <Dialog open={!!pendingPhoto} onOpenChange={open => { if (!open && !props.uploading) setPendingPhoto(null); }}>
        <DialogContent dir="rtl" className="w-[calc(100%-2rem)] max-w-lg">
          <DialogTitle className="text-right">{pendingPhoto?.video ? 'שליחת סרטון' : 'שליחת תמונה'}</DialogTitle>
          {pendingPhoto?.video && <video src={pendingPhoto.url} controls playsInline aria-label="תצוגה מקדימה של הסרטון" className="max-h-[55dvh] w-full rounded-md bg-black" onLoadedMetadata={e => { const d = e.currentTarget.duration; setPendingPhoto(p => p ? { ...p, seconds: Number.isFinite(d) ? d : 0 } : p); }} />}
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
          <AlertDialogHeader><AlertDialogTitle className="text-right">למחוק את המדיה לכולם?</AlertDialogTitle>
            <AlertDialogDescription className="text-right">הקובץ יימחק לצמיתות מהשיחה אצל כל המשתתפים ולא ניתן יהיה לשחזר אותו.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (confirmDelete) props.onDeleteMedia(confirmDelete); setConfirmDelete(null); }}>מחיקה</AlertDialogAction>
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
