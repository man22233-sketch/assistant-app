import { useState } from 'react';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

// إملاء صوتي بالعربية: النص يظهر مباشرة في حقل الكتابة
export function useDictation(onText: (t: string) => void) {
  const [listening, setListening] = useState(false);
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', () => setListening(false));
  useSpeechRecognitionEvent('result', (e) => onText(e.results[0]?.transcript ?? ''));

  const toggle = async () => {
    if (listening) { ExpoSpeechRecognitionModule.stop(); return; }
    const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!p.granted) return;
    Speech.stop();
    ExpoSpeechRecognitionModule.start({ lang: 'ar-SA', interimResults: true });
  };
  return { listening, toggle };
}

export const speak = (text: string) => Speech.speak(text, { language: 'ar-SA' });
export const stopSpeaking = () => Speech.stop();
