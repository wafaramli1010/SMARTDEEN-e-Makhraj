// Enjin Audio Bersama untuk e-Makhraj (Fasa 1: Rakaman Audio Sebenar & Main Balik)
// Digunakan oleh modul Semak Kendiri, Pasangan Keliru, dan Surah Al-Fatihah.

export type AudioEngineErrorCode =
  | 'NOT_SUPPORTED'
  | 'PERMISSION_DENIED'
  | 'NO_MICROPHONE'
  | 'RECORDER_ERROR'
  | 'EMPTY_RECORDING';

export type SoundActivityStatus = 'detected' | 'not-detected' | 'unavailable';

export interface AudioRecordingError {
  code: AudioEngineErrorCode;
  message: string;
}

export interface RecordedAudioResult {
  blob: Blob;
  audioUrl: string;
  mimeType: string;
  durationMs: number;
  /**
   * Status pengesanan paras bunyi mikrofon:
   * - 'detected': bunyi melebihi ambang asas dikesan
   * - 'not-detected': analisis berjalan, tetapi tiada bunyi jelas dikesan
   * - 'unavailable': AnalyserNode tidak tersedia/gagal (bukan bermakna rakaman senyap)
   * Ini BUKAN pengesahan ketepatan sebutan atau makhraj.
   */
  soundActivityStatus: SoundActivityStatus;
  /** true jika bunyi dikesan, false jika senyap, null jika analisis paras bunyi tidak tersedia. */
  hasSoundActivity: boolean | null;
  isSoundAnalysisAvailable: boolean;
  peakLevel: number;
  averageLevel: number;
}

export interface StartRecordingOptions {
  /** Had masa maksimum rakaman dalam milisaat (cth: 4500 = 4.5 saat). Tetapkan 0 untuk tiada had masa automatik. */
  maxDurationMs?: number;
  /** Ambang asas paras bunyi (0-100) untuk penunjuk aktiviti bunyi pada mikrofon (bukan penentu makhraj). */
  soundActivityThreshold?: number;
  /** Tetapan kekangan mikrofon. Lalai mematikan AGC/NS/EC bagi memelihara ciri akustik mentah untuk MFCC & DTW. */
  audioConstraints?: MediaTrackConstraints;
  /** Dipanggil secara berterusan semasa rakaman untuk mengemas kini meter paras bunyi di UI. */
  onLevelChange?: (level: number, isSoundActive: boolean) => void;
  /** Dipanggil apabila rakaman tamat dengan sah dan Audio Blob berjaya dihasilkan. */
  onComplete: (result: RecordedAudioResult) => void;
  /** Dipanggil jika berlaku ralat mikrofon atau rakaman. */
  onError: (error: AudioRecordingError) => void;
}

export interface AudioRecordingController {
  /** Hentikan rakaman dan hasilkan Audio Blob melalui onComplete. */
  stop: () => void;
  /** Batalkan rakaman serta-merta dan matikan mikrofon tanpa menghasilkan keputusan. */
  cancel: () => void;
  /** Semak sama ada sesi ini masih aktif atau sedang dimulakan. */
  isRecording: () => boolean;
}

const DEFAULT_MAX_DURATION_MS = 4500;
const DEFAULT_SOUND_ACTIVITY_THRESHOLD = 16;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }

  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];

  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  return '';
}

function mapMicrophoneError(err: unknown): AudioRecordingError {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return {
        code: 'PERMISSION_DENIED',
        message:
          'Akses mikrofon tidak dibenarkan. Sila benarkan penggunaan mikrofon pada pelayar atau tetapan peranti anda.',
      };
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return {
        code: 'NO_MICROPHONE',
        message: 'Tiada mikrofon dikesan pada peranti anda. Sila sambungkan mikrofon dan cuba semula.',
      };
    }
  }

  return {
    code: 'RECORDER_ERROR',
    message: 'Mikrofon gagal dimulakan. Sila pastikan tiada aplikasi lain yang sedang menggunakannya.',
  };
}

/**
 * Memulakan sesi rakaman audio sebenar menggunakan MediaRecorder.
 * Mikrofon akan dimatikan secara automatik selepas rakaman tamat, gagal, atau dibatalkan.
 */
export function startAudioRecording(
  options: StartRecordingOptions
): AudioRecordingController {
  const maxDurationMs =
    options.maxDurationMs === undefined ? DEFAULT_MAX_DURATION_MS : options.maxDurationMs;
  const soundThreshold =
    options.soundActivityThreshold === undefined
      ? DEFAULT_SOUND_ACTIVITY_THRESHOLD
      : options.soundActivityThreshold;

  let state: 'initializing' | 'recording' | 'stopping' | 'stopped' | 'cancelled' | 'error' =
    'initializing';
  let hasError = false;
  let callbacksClosed = false;

  let stream: MediaStream | null = null;
  let mediaRecorder: MediaRecorder | null = null;
  let audioContext: AudioContext | null = null;
  let rafId: number | null = null;
  let timeoutId: number | null = null;
  let unsupportedTimeoutId: number | null = null;

  const chunks: BlobPart[] = [];
  let startTimeMs = 0;
  let totalFrames = 0;
  let activeSoundFrames = 0;
  let levelSum = 0;
  let peakLevel = 0;
  let analyserReady = false;

  const cleanupResources = () => {
    if (unsupportedTimeoutId !== null) {
      window.clearTimeout(unsupportedTimeoutId);
      unsupportedTimeoutId = null;
    }

    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }

    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (audioContext) {
      const ctxToClose = audioContext;
      audioContext = null;
      ctxToClose.close().catch(() => {});
    }

    if (stream) {
      const streamToStop = stream;
      stream = null;
      streamToStop.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // abaikan ralat hentikan trek mikrofon
        }
      });
    }

    if (!callbacksClosed) {
      options.onLevelChange?.(0, false);
    }
  };

  const failRecording = (error: AudioRecordingError) => {
    if (callbacksClosed || hasError || state === 'cancelled' || state === 'stopped') return;
    hasError = true;
    state = 'error';
    cleanupResources();
    callbacksClosed = true;
    options.onError(error);
  };

  const cancelRecording = () => {
    if (callbacksClosed || state === 'stopped' || state === 'cancelled' || state === 'error') {
      return;
    }
    state = 'cancelled';

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try {
        mediaRecorder.stop();
      } catch {
        // abaikan
      }
    }

    cleanupResources();
    callbacksClosed = true;
  };

  const finishRecording = () => {
    if (callbacksClosed) return;

    if (state === 'initializing') {
      failRecording({
        code: 'EMPTY_RECORDING',
        message: 'Rakaman dihentikan sebelum mikrofon sempat bersedia. Sila cuba semula.',
      });
      return;
    }

    if (state !== 'recording' || hasError) return;
    state = 'stopping';

    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }

    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try {
        mediaRecorder.stop();
      } catch {
        failRecording({
          code: 'RECORDER_ERROR',
          message: 'Ralat berlaku semasa menghentikan rakaman audio.',
        });
      }
    } else {
      failRecording({
        code: 'RECORDER_ERROR',
        message: 'Perakam audio tidak aktif.',
      });
    }
  };

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function' ||
    typeof MediaRecorder === 'undefined'
  ) {
    hasError = true;
    state = 'error';
    unsupportedTimeoutId = window.setTimeout(() => {
      unsupportedTimeoutId = null;
      if (callbacksClosed) return;
      callbacksClosed = true;
      options.onError({
        code: 'NOT_SUPPORTED',
        message: 'Rakaman audio (MediaRecorder) tidak disokong pada pelayar atau peranti ini.',
      });
    }, 0);

    return {
      stop: () => {},
      cancel: cancelRecording,
      isRecording: () => false,
    };
  }

  const resolvedConstraints: MediaTrackConstraints = options.audioConstraints ?? {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
  };

  navigator.mediaDevices
    .getUserMedia({
      audio: resolvedConstraints,
    })
    .then(async (mediaStream) => {
      if (callbacksClosed || state !== 'initializing' || hasError) {
        mediaStream.getTracks().forEach((track) => track.stop());
        return;
      }

      stream = mediaStream;

      let analyser: AnalyserNode | null = null;
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (AudioContextCtor) {
        try {
          const ctx = new AudioContextCtor();
          audioContext = ctx;

          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }

          if (callbacksClosed || state !== 'initializing' || hasError) {
            cleanupResources();
            return;
          }

          const source = ctx.createMediaStreamSource(mediaStream);
          const createdAnalyser = ctx.createAnalyser();
          createdAnalyser.fftSize = 512;
          createdAnalyser.smoothingTimeConstant = 0.65;
          source.connect(createdAnalyser);
          analyser = createdAnalyser;
          analyserReady = true;
        } catch {
          if (callbacksClosed || state !== 'initializing' || hasError) {
            cleanupResources();
            return;
          }
          if (audioContext) {
            audioContext.close().catch(() => {});
            audioContext = null;
          }
          analyser = null;
          analyserReady = false;
        }
      }

      if (callbacksClosed || state !== 'initializing' || hasError) {
        cleanupResources();
        return;
      }

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(mediaStream, { mimeType })
        : new MediaRecorder(mediaStream);

      mediaRecorder = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (!callbacksClosed && !hasError && state !== 'cancelled' && event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        failRecording({
          code: 'RECORDER_ERROR',
          message: 'Berlaku ralat semasa merakam audio. Sila cuba semula.',
        });
      };

      recorder.onstop = () => {
        const shouldIgnoreCompletion =
          callbacksClosed ||
          hasError ||
          state === 'cancelled' ||
          state === 'error' ||
          state === 'stopped';

        cleanupResources();

        if (shouldIgnoreCompletion) {
          return;
        }

        const actualMimeType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: actualMimeType });
        const durationMs = Math.max(0, Math.round(performance.now() - startTimeMs));

        if (blob.size === 0) {
          failRecording({
            code: 'EMPTY_RECORDING',
            message: 'Tiada data audio berjaya dirakam. Sila cuba rakam semula.',
          });
          return;
        }

        state = 'stopped';
        callbacksClosed = true;

        const audioUrl = URL.createObjectURL(blob);
        const isSoundAnalysisAvailable = analyserReady && totalFrames > 0;

        let soundActivityStatus: SoundActivityStatus = 'unavailable';
        let hasSoundActivity: boolean | null = null;

        if (isSoundAnalysisAvailable) {
          const detected = activeSoundFrames >= 3 && peakLevel > soundThreshold;
          soundActivityStatus = detected ? 'detected' : 'not-detected';
          hasSoundActivity = detected;
        }

        const averageLevel = totalFrames > 0 ? Math.round(levelSum / totalFrames) : 0;

        options.onComplete({
          blob,
          audioUrl,
          mimeType: actualMimeType,
          durationMs,
          soundActivityStatus,
          hasSoundActivity,
          isSoundAnalysisAvailable,
          peakLevel,
          averageLevel,
        });
      };

      try {
        startTimeMs = performance.now();
        state = 'recording';
        recorder.start();
      } catch {
        failRecording({
          code: 'RECORDER_ERROR',
          message: 'Perakam audio gagal dimulakan pada peranti ini.',
        });
        return;
      }

      if (analyser) {
        const activeAnalyser = analyser;
        const timeData = new Uint8Array(activeAnalyser.frequencyBinCount);

        const monitorLoop = () => {
          if (callbacksClosed || state !== 'recording' || hasError) return;

          activeAnalyser.getByteTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const normalized = (timeData[i] - 128) / 128;
            sumSq += normalized * normalized;
          }

          const level = Math.min(100, Math.round(Math.sqrt(sumSq / timeData.length) * 450));
          const isSoundActive = level > soundThreshold;

          totalFrames += 1;
          levelSum += level;
          if (level > peakLevel) {
            peakLevel = level;
          }
          if (isSoundActive) {
            activeSoundFrames += 1;
          }

          options.onLevelChange?.(level, isSoundActive);
          rafId = window.requestAnimationFrame(monitorLoop);
        };

        monitorLoop();
      }

      if (maxDurationMs > 0) {
        timeoutId = window.setTimeout(() => {
          finishRecording();
        }, maxDurationMs);
      }
    })
    .catch((err) => {
      if (callbacksClosed || state === 'cancelled' || hasError) {
        cleanupResources();
        return;
      }
      failRecording(mapMicrophoneError(err));
    });

  return {
    stop: finishRecording,
    cancel: cancelRecording,
    isRecording: () => !callbacksClosed && (state === 'recording' || state === 'initializing'),
  };
}

/**
 * Membersihkan URL blob sementara daripada memori pelayar apabila tidak lagi digunakan.
 */
export function revokeAudioUrl(url: string | null | undefined): void {
  if (url && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // abaikan
    }
  }
}

export interface PlayAudioOptions {
  fallbackSrc?: string;
  onEnded?: () => void;
  onError?: () => void;
}

export interface AudioPlaybackManager {
  /** Memainkan satu audio pada satu masa (audio sebelumnya akan dibatalkan serta-merta). */
  play: (src: string, options?: PlayAudioOptions) => void;
  /** Menghentikan audio yang sedang dimainkan dan membatalkan sebarang fallback tertunda. */
  stop: () => void;
  /** Menyemak sama ada audio sedang dimainkan. */
  isPlaying: () => boolean;
}

/**
 * Pengurus main balik audio tunggal bagi memastikan audio rujukan dan rakaman pengguna
 * tidak dimainkan serentak serta mencegah audio lama/fallback dimainkan dua kali atau bertindih.
 */
export function createAudioPlaybackManager(): AudioPlaybackManager {
  let currentAudio: HTMLAudioElement | null = null;
  let activePlaybackId = 0;

  const stop = () => {
    activePlaybackId += 1;

    if (currentAudio) {
      const audioToStop = currentAudio;
      currentAudio = null;
      audioToStop.onended = null;
      audioToStop.onerror = null;
      try {
        audioToStop.pause();
        audioToStop.currentTime = 0;
      } catch {
        // abaikan
      }
    }
  };

  const play = (src: string, options?: PlayAudioOptions) => {
    stop();
    const playbackId = activePlaybackId;

    const audio = new Audio(src);
    currentAudio = audio;
    let handledPrimaryFailure = false;

    const cleanupIfCurrent = (target: HTMLAudioElement) => {
      if (currentAudio === target) {
        currentAudio = null;
      }
    };

    const handleEnded = (target: HTMLAudioElement) => {
      if (playbackId !== activePlaybackId) return;
      target.onended = null;
      target.onerror = null;
      cleanupIfCurrent(target);
      options?.onEnded?.();
    };

    const handleFallbackOrError = () => {
      if (handledPrimaryFailure || playbackId !== activePlaybackId) return;
      handledPrimaryFailure = true;

      audio.onended = null;
      audio.onerror = null;
      cleanupIfCurrent(audio);

      if (options?.fallbackSrc && options.fallbackSrc !== src) {
        const fallbackAudio = new Audio(options.fallbackSrc);
        currentAudio = fallbackAudio;
        let handledFallbackFailure = false;

        const handleFallbackFailure = () => {
          if (handledFallbackFailure || playbackId !== activePlaybackId) return;
          handledFallbackFailure = true;
          fallbackAudio.onended = null;
          fallbackAudio.onerror = null;
          cleanupIfCurrent(fallbackAudio);
          options?.onError?.();
        };

        fallbackAudio.onended = () => handleEnded(fallbackAudio);
        fallbackAudio.onerror = handleFallbackFailure;

        fallbackAudio.play().catch(handleFallbackFailure);
        return;
      }

      options?.onError?.();
    };

    audio.onended = () => handleEnded(audio);
    audio.onerror = handleFallbackOrError;

    audio.play().catch(handleFallbackOrError);
  };

  return {
    play,
    stop,
    isPlaying: () => currentAudio !== null,
  };
}