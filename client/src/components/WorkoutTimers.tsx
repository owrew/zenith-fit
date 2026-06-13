import React, { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Timer, Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

// --- Workout Session Timer ---
export function WorkoutSessionTimer() {
  const [elapsed, setElapsed] = useState(0);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const savedStart = localStorage.getItem("workout_start_time");
    const savedElapsed = localStorage.getItem("workout_elapsed_base");
    const savedActive = localStorage.getItem("workout_timer_active") === "true";

    if (savedActive && savedStart) {
      const startTime = parseInt(savedStart);
      const now = Date.now();
      const currentElapsed = Math.floor((now - startTime) / 1000) + (parseInt(savedElapsed || "0"));
      setElapsed(currentElapsed);
      setIsActive(true);
    } else if (savedElapsed) {
      setElapsed(parseInt(savedElapsed));
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive) {
      interval = setInterval(() => {
        setElapsed((prev) => {
          const next = prev + 1;
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const handleStart = () => {
    setIsActive(true);
    localStorage.setItem("workout_start_time", Date.now().toString());
    localStorage.setItem("workout_timer_active", "true");
  };

  const handlePause = () => {
    setIsActive(false);
    localStorage.setItem("workout_timer_active", "false");
    localStorage.setItem("workout_elapsed_base", elapsed.toString());
  };

  const handleReset = () => {
    setIsActive(false);
    setElapsed(0);
    localStorage.removeItem("workout_start_time");
    localStorage.removeItem("workout_elapsed_base");
    localStorage.setItem("workout_timer_active", "false");
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs > 0 ? hrs.toString().padStart(2, '0') + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-4 bg-white/5 border border-white/10 px-4 py-2 rounded-2xl backdrop-blur-md">
      <div className="flex items-center gap-2">
        <Timer className="w-4 h-4 text-purple-400" />
        <span className="font-black tabular-nums text-lg min-w-[80px]">{formatTime(elapsed)}</span>
      </div>
      <div className="flex gap-1">
        {isActive ? (
          <Button size="icon" variant="ghost" onClick={handlePause} className="h-8 w-8 hover:bg-white/10">
            <Pause className="w-4 h-4" />
          </Button>
        ) : (
          <Button size="icon" variant="ghost" onClick={handleStart} className="h-8 w-8 hover:bg-white/10 text-emerald-400">
            <Play className="w-4 h-4" />
          </Button>
        )}
        <Button size="icon" variant="ghost" onClick={handleReset} className="h-8 w-8 hover:bg-white/10 text-red-400">
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// --- Rest Timer ---
export function RestTimer() {
  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      if (soundEnabled) {
        // Play sound if possible, or just toast
        const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
        audio.play().catch(() => {});
      }
      toast.success("Rest over! Next set.");
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, soundEnabled]);

  const startTimer = (seconds: number) => {
    setTimeLeft(seconds);
    setIsActive(true);
  };

  return (
    <div className="bg-white/5 border border-white/10 p-4 rounded-3xl backdrop-blur-md">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xs font-black uppercase tracking-widest text-gray-500">Rest Timer</h3>
        <Button variant="ghost" size="icon" onClick={() => setSoundEnabled(!soundEnabled)} className="h-6 w-6 text-gray-500">
          {soundEnabled ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
        </Button>
      </div>
      
      <div className="text-center mb-6">
        <span className={`text-5xl font-black tabular-nums transition-colors ${timeLeft < 10 && timeLeft > 0 ? 'text-red-500' : 'text-white'}`}>
          {timeLeft}s
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        {[30, 60, 90, 120].map((s) => (
          <Button 
            key={s} 
            variant="outline" 
            size="sm" 
            onClick={() => startTimer(s)}
            className="border-white/5 hover:bg-white/10 text-[10px] font-black h-8"
          >
            {s}s
          </Button>
        ))}
      </div>

      {isActive && (
        <Button 
          variant="ghost" 
          onClick={() => setIsActive(false)}
          className="w-full h-8 text-[10px] font-black hover:bg-red-500/10 text-red-400"
        >
          STOP
        </Button>
      )}
    </div>
  );
}
