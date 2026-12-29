'use client';
import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/ui/Icon';
import { Button } from '@/ui/kit';

/** Reads a QR code with the camera of the computer or tablet. Pictures never leave the page. */
export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState<'blocked' | 'missing' | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const found = useRef(onCode);
  useEffect(() => {
    found.current = onCode;
  });

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    const look = () => {
      const picture = video.current;
      if (stopped || !picture || !context) return;
      if (picture.videoWidth) {
        canvas.width = 640;
        canvas.height = Math.round((640 * picture.videoHeight) / picture.videoWidth);
        context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
        if (code?.data) {
          setOn(false);
          found.current(code.data);
          return;
        }
      }
      timer = setTimeout(look, 200);
    };

    void (async () => {
      try {
        // Without HTTPS the browser has no `mediaDevices` at all.
        if (!navigator.mediaDevices) throw new DOMException('', 'NotFoundError');
        const opened = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (stopped) return opened.getTracks().forEach((track) => track.stop());
        stream = opened;
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        look();
      } catch (error) {
        if (stopped) return;
        const refused = error instanceof DOMException && error.name === 'NotAllowedError';
        setProblem(refused ? 'blocked' : 'missing');
        setOn(false);
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [on]);

  if (on) {
    return (
      <div className="stack">
        <div className="camera">
          <video ref={video} muted playsInline aria-label={t('gate.camera')} />
        </div>
        <Button variant="outline" onClick={() => setOn(false)}>
          {t('gate.stop')}
        </Button>
      </div>
    );
  }
  return (
    <div className="stack">
      <Button
        onClick={() => {
          setProblem(null);
          setOn(true);
        }}
      >
        <Icon name="qr" size={20} />
        {t('gate.scan')}
      </Button>
      {problem ? (
        <p className="alert amber" role="alert">
          {t(`gate.${problem}`)}
        </p>
      ) : null}
    </div>
  );
}
