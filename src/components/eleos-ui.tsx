
"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Languages, Volume2, ShieldCheck, Zap, PowerOff, Navigation, AlertTriangle } from "lucide-react";
import { useSpeech } from "@/hooks/use-speech";
import { CameraView } from "@/components/camera-view";
import { detectAndAnnounceObjects } from "@/ai/flows/object-detection-announcement";
import { cn } from "@/lib/utils";

export function EleosUI() {
  const { currentLanguage, languageLabel, speak, cycleLanguage, vibrateWarning } = useSpeech();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAiActive, setIsAiActive] = useState(false);
  const [isJourneyMode, setIsJourneyMode] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState<string>("");
  const [isIntensiveWarning, setIsIntensiveWarning] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const wakeLockRef = useRef<any>(null);

  // Auto-reset rate limit after 60 seconds
  useEffect(() => {
    if (isRateLimited) {
      const timer = setTimeout(() => setIsRateLimited(false), 60000);
      return () => clearTimeout(timer);
    }
  }, [isRateLimited]);

  // Request Wake Lock to prevent screen sleep during Journey Mode
  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
      }
    } catch (err) {
      console.error("Wake Lock error:", err);
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  };

  /**
   * Linear horizontal mapping to clock face
   * 0.0 (Left) -> 9 o'clock
   * 0.5 (Center) -> 12 o'clock
   * 1.0 (Right) -> 3 o'clock
   */
  const getClockTime = (x: number) => {
    if (x < 0.08) return "9 o'clock";
    if (x < 0.16) return "10 o'clock";
    if (x < 0.25) return "11 o'clock";
    if (x < 0.42) return "11:30";
    if (x >= 0.42 && x <= 0.58) return "12 o'clock";
    if (x < 0.75) return "1 o'clock";
    if (x < 0.83) return "2 o'clock";
    return "3 o'clock";
  };

  const estimateDistance = (height: number) => {
    if (height > 0.85) return 0.5;
    if (height > 0.6) return 1.0;
    if (height > 0.4) return 2.0;
    if (height > 0.2) return 5.0;
    return 10.0;
  };

  const handleFrame = useCallback(async (dataUri: string) => {
    if (isProcessing || !isAiActive || isRateLimited) return;
    setIsProcessing(true);
    
    try {
      const result = await detectAndAnnounceObjects({ imageDataUri: dataUri });
      
      if (result.detectedObjects && result.detectedObjects.length > 0) {
        // Find critical obstacles in the center path
        const centerObstacles = result.detectedObjects.filter(obj => 
          obj.boundingBox.x > 0.4 && obj.boundingBox.x < 0.6 &&
          (obj.name.toLowerCase().includes("wall") || 
           obj.name.toLowerCase().includes("furniture") || 
           obj.name.toLowerCase().includes("person"))
        );

        if (centerObstacles.length > 0) {
          const nearestCenter = centerObstacles[0];
          const dist = estimateDistance(nearestCenter.boundingBox.height);
          if (dist <= 1.0) {
            setIsIntensiveWarning(true);
            vibrateWarning(1.0);
            speak("STOP. Obstacle directly ahead.");
            setIsProcessing(false);
            return;
          }
        }
        
        setIsIntensiveWarning(false);

        // General Announcement Priority
        const best = result.detectedObjects[0];
        const clock = getClockTime(best.boundingBox.x);
        const dist = estimateDistance(best.boundingBox.height);
        
        let announcement = `${best.name} at ${clock}, ${dist.toFixed(1)} meters.`;
        
        // Priority for "Exit" detection
        const exit = result.detectedObjects.find(obj => 
          obj.name.toLowerCase().includes("door") || 
          obj.name.toLowerCase().includes("exit") ||
          obj.name.toLowerCase().includes("opening")
        );
        
        if (exit) {
          const exitClock = getClockTime(exit.boundingBox.x);
          announcement = `Exit available at ${exitClock}.`;
        }

        if (announcement !== lastAnnouncement) {
          setLastAnnouncement(announcement);
          speak(announcement);
        }
      }
    } catch (error: any) {
      console.error("ELEOS processing error:", error);
      if (error?.message?.includes("429")) {
        setIsRateLimited(true);
        speak("System limit reached. Pausing for one minute.");
      }
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, isAiActive, lastAnnouncement, speak, vibrateWarning, isRateLimited]);

  const toggleJourney = () => {
    const nextState = !isJourneyMode;
    setIsJourneyMode(nextState);
    setIsAiActive(nextState);
    
    if (nextState) {
      requestWakeLock();
      speak("ELEOS is active – Safeguarding your journey.");
    } else {
      releaseWakeLock();
      speak("Journey ended.");
    }
  };

  return (
    <div className="relative flex flex-col h-screen w-full bg-background overflow-hidden">
      {/* Viewfinder area */}
      <div className="flex-grow relative h-[45vh]">
        <CameraView 
          onFrame={handleFrame} 
          isProcessing={isProcessing} 
          isAiEnabled={isAiActive} 
          isRateLimited={isRateLimited}
        />
        
        {isIntensiveWarning && (
          <div className="absolute inset-0 bg-destructive/90 flex items-center justify-center animate-pulse border-[20px] border-destructive z-50">
            <div className="bg-background p-12 rounded-2xl flex flex-col items-center gap-6 shadow-2xl">
              <AlertTriangle className="w-40 h-40 text-destructive" />
              <span className="text-8xl font-black text-destructive uppercase">STOP</span>
            </div>
          </div>
        )}

        {isJourneyMode && (
          <div className="absolute top-6 left-0 w-full flex justify-center px-4 pointer-events-none z-40">
            <div className="bg-primary text-black py-3 px-8 rounded-full flex items-center gap-3 shadow-[0_0_30px_rgba(253,224,71,0.6)] border-4 border-black">
              <ShieldCheck className="w-8 h-8" />
              <span className="text-lg font-black tracking-widest uppercase">ELEOS ACTIVE</span>
            </div>
          </div>
        )}

        {lastAnnouncement && isAiActive && !isIntensiveWarning && !isRateLimited && (
          <div className="absolute bottom-8 left-0 w-full flex justify-center px-8 z-40">
            <div className="bg-primary text-black py-8 px-12 rounded-2xl shadow-[0_0_60px_rgba(253,224,71,0.5)] border-4 border-white flex items-center gap-6 max-w-2xl">
              <Volume2 className="w-12 h-12 shrink-0" />
              <span className="text-3xl font-black uppercase leading-tight tracking-tight">{lastAnnouncement}</span>
            </div>
          </div>
        )}
      </div>

      {/* Control Panel */}
      <div className="h-[55vh] bg-background border-t-[16px] border-primary p-6 flex flex-col gap-6">
        <button
          onClick={toggleJourney}
          className={cn(
            "blind-first-button w-full border-8 text-5xl font-black uppercase flex-row gap-8 h-36 transition-colors",
            isJourneyMode 
              ? "bg-destructive border-white text-white" 
              : "bg-primary border-primary text-black"
          )}
          aria-label={isJourneyMode ? "End Journey" : "Start Journey"}
        >
          {isJourneyMode ? <PowerOff className="w-16 h-16" /> : <Navigation className="w-16 h-16" />}
          {isJourneyMode ? "STOP" : "START"}
        </button>

        <div className="grid grid-cols-2 gap-6 flex-grow">
          <button
            onClick={cycleLanguage}
            className="blind-first-button bg-background border-primary text-primary"
            aria-label={`Switch Language. Current: ${languageLabel}`}
          >
            <Languages className="w-20 h-20 mb-2" />
            <span className="text-3xl font-black uppercase">Lang</span>
            <span className="text-xl font-bold">{languageLabel}</span>
          </button>

          <button
            onClick={() => {
              const newState = !isAiActive;
              setIsAiActive(newState);
              speak(newState ? "AI Scan Active" : "AI Scan Paused");
            }}
            className={cn(
              "blind-first-button transition-all",
              isAiActive ? "bg-primary border-white text-black" : "bg-muted border-muted text-muted-foreground"
            )}
            aria-label={isAiActive ? "Pause AI Scan" : "Resume AI Scan"}
          >
            <Zap className={cn("w-20 h-20 mb-2", !isAiActive && "opacity-20")} />
            <span className="text-3xl font-black uppercase">{isAiActive ? "LIVE" : "IDLE"}</span>
          </button>
        </div>

        <button
          onClick={() => speak("ELEOS is your mobility assistant. We use spatial clock orientation. 12 o'clock is directly ahead. If you feel rapid vibration, stop immediately.")}
          className="blind-first-button w-full bg-black border-white text-white h-24"
          aria-label="How to use ELEOS"
        >
          <span className="text-2xl font-black uppercase tracking-widest underline decoration-[12px]">HELP / INFO</span>
        </button>
      </div>

      <div className="sr-only" role="status" aria-live="assertive">
        {isRateLimited ? "Quota reached." : (isIntensiveWarning ? "STOP" : lastAnnouncement)}
      </div>
    </div>
  );
}
