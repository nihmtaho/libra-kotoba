import { useEffect, useRef, useState } from 'react';
import { repository } from '../../db';
import type { Language } from '../../db/types';
import { Button } from '../../ui/Button';

export interface SpeakButtonProps {
  text: string;
  language: Language;
  audioId?: number;
}

export function SpeakButton({ text, language, audioId }: SpeakButtonProps) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioId === undefined) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    repository.getMedia(audioId).then((record) => {
      if (cancelled || !record) return;
      objectUrl = URL.createObjectURL(new Blob([record.bytes], { type: record.mime }));
      setAudioUrl(objectUrl);
    }).catch(() => {
      // Fall back to Web Speech when the note audio cannot be read.
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [audioId]);

  if (!text && audioUrl === null) return null;

  function speak() {
    if (audioUrl && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'ja' ? 'ja-JP' : 'en-US';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={speak}>
        Nghe
      </Button>
      {audioUrl ? <audio ref={audioRef} src={audioUrl} preload="auto" hidden /> : null}
    </>
  );
}
