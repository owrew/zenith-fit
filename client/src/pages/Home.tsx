import { useEffect, useState, useMemo, useCallback } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { 
  CheckCircle2, Circle, Zap, TrendingUp, Calendar, 
  LogOut, Plus, Droplets, Scale, Award, ArrowUpRight,
  ChevronRight, Activity, BookOpen, Clock, BarChart3, Pencil,
  Camera, Ruler, Target, ChevronLeft, Flame, Settings as SettingsIcon,
  Trophy
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import confetti from "canvas-confetti";
import { WorkoutSessionTimer, RestTimer } from "@/components/WorkoutTimers";
import { WorkoutCalendar } from "@/components/WorkoutCalendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const COLORS = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8", "#F7DC6F", "#BB8FCE"];
const GOALS = ["Muscle Gain", "Fat Loss", "Visible Abs", "Strength", "General Fitness"];

const MOTIVATIONAL_MESSAGES = {
  workout_complete: [
    "Excellent work today! Your future self is thanking you.",
    "Consistency is the key, and you just turned the lock!",
    "Great work! Another step closer to your zenith.",
    "That sweat looks good on you. Keep pushing!",
    "Success is the sum of small efforts repeated daily."
  ],
  streak_milestone: [
    "Unstoppable! New streak record!",
    "You're on fire! Keep the momentum going.",
    "Look at you! Pure dedication.",
    "The streak continues! You're a machine!"
  ],
  missed_workouts: [
    "Welcome back! We missed you. Ready to crush it?",
    "Every day is a fresh start. Let's get moving!",
    "Consistency is hard, but you're stronger. Let's go!",
    "Don't look back, you're not going that way. Focus on today!"
  ],
  personal_record: [
    "NEW PERSONAL RECORD! You're getting stronger!",
    "BOOM! That's a PR! Incredible strength.",
    "Limits are meant to be broken. You just proved it!",
    "Powerhouse! That's a new high for you."
  ]
};

const getRandomMessage = (type: keyof typeof MOTIVATIONAL_MESSAGES) => {
  const messages = MOTIVATIONAL_MESSAGES[type];
  return messages[Math.floor(Math.random() * messages.length)];
};

export default function Home() {
  const { user, loading: authLoading, logout } = useAuth();
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [email, setEmail] = useState("");
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [isWeightDialogOpen, setIsWeightDialogOpen] = useState(false);
  const [newWeight, setNewWeight] = useState("");
  const [editingExerciseNotes, setEditingExerciseNotes] = useState<{ id: number, name: string, notes: string, weight?: string } | null>(null);
  const [dayNotes, setDayNotes] = useState("");
  
  const [isMeasurementsDialogOpen, setIsMeasurementsDialogOpen] = useState(false);
  const [measurements, setMeasurements] = useState({
    chest: "", waist: "", arms: "", shoulders: "", thighs: ""
  });

  const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);
  const [photoData, setPhotoData] = useState({ url: "", category: "Front" as any });

  const [weightView, setWeightView] = useState<'WEEK' | 'MONTH'>('WEEK');

  const [newExercise, setNewExercise] = useState({
    name: "",
    description: "",
    sets: 3,
    reps: "10-12",
    restSeconds: 60,
    notes: "",
  });

  const utils = trpc.useUtils();
  const todayStr = new Date().toISOString().split('T')[0];
  
  const selectedDate = useMemo(() => {
    if (!selectedDay) return "";
    const now = new Date();
    const todayIndex = now.getDay();
    const targetIndex = DAYS.indexOf(selectedDay);
    const diff = targetIndex - todayIndex;
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + diff);
    return targetDate.toISOString().split('T')[0];
  }, [selectedDay]);

  const { data: settings } = trpc.settings.getSettings.useQuery(undefined, { enabled: !!user });
  const { data: measurementsHistory } = trpc.metrics.getMeasurements.useQuery(undefined, { enabled: !!user });
  const { data: photoHistory } = trpc.metrics.getPhotos.useQuery(undefined, { enabled: !!user });
  const { data: streak } = trpc.streak.getStreak.useQuery(undefined, { enabled: !!user });

  const playSound = useCallback((type: 'success' | 'achievement' | 'pr') => {
    if (!settings?.soundEnabled) return;
    
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'success') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
    } else if (type === 'achievement') {
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.2);
    } else {
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(329.63, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(659.25, audioCtx.currentTime + 0.15);
    }

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.3);
  }, [settings]);

  const triggerCelebration = useCallback((achievementName: string) => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#a855f7', '#3b82f6', '#10b981']
    });

    playSound('achievement');
    toast.success(`ACHIEVEMENT UNLOCKED: ${achievementName.toUpperCase()}`, {
      description: "View it in your Awards gallery!",
      duration: 5000,
    });
  }, [playSound]);

  useEffect(() => {
    if (streak?.lastWorkoutDate) {
      const last = new Date(streak.lastWorkoutDate);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - last.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 2) {
        toast(getRandomMessage('missed_workouts'), {
          icon: <Flame className="text-orange-500" />,
          duration: 6000
        });
      }
    }
  }, [streak]);

  const updateGoalMutation = trpc.settings.updateGoal.useMutation({
    onSuccess: () => {
      toast.success("Goal updated!");
      utils.settings.getSettings.invalidate();
    }
  });

  const addMeasurementMutation = trpc.metrics.addMeasurement.useMutation({
    onSuccess: () => {
      toast.success("Measurements saved!");
      setIsMeasurementsDialogOpen(false);
      utils.metrics.getMeasurements.invalidate();
    }
  });

  const addPhotoMutation = trpc.metrics.addPhoto.useMutation({
    onSuccess: () => {
      toast.success("Photo added to timeline!");
      setIsPhotoDialogOpen(false);
      utils.metrics.getPhotos.invalidate();
    }
  });

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: () => {
      utils.auth.me.invalidate();
      toast.success("Welcome back!");
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const { data: dayPlan } = trpc.workout.getDayPlan.useQuery(
    { dayOfWeek: selectedDay },
    { enabled: !!user && !!selectedDay }
  );

  const { data: selectedDayProgress } = trpc.progress.getDateProgress.useQuery(
    { date: selectedDate },
    { enabled: !!user && !!selectedDate }
  );

  const { data: todayProgress } = trpc.progress.getTodayProgress.useQuery(undefined, {
    enabled: !!user,
  });

  const { data: weightHistory } = trpc.metrics.getHistory.useQuery(undefined, {
    enabled: !!user,
  });

  const { data: waterIntake } = trpc.water.getDaily.useQuery(
    { date: todayStr },
    { enabled: !!user }
  );

  const { data: globalStats } = trpc.progress.getGlobalStats.useQuery(undefined, {
    enabled: !!user,
  });

  const updateDayNotesMutation = trpc.progress.updateDayNotes.useMutation({
    onSuccess: () => {
      toast.success("Workout journal updated");
      utils.progress.getDateProgress.invalidate();
    }
  });

  const updateExerciseNotesMutation = trpc.progress.updateExerciseNotes.useMutation({
    onSuccess: () => {
      toast.success("Notes saved");
      utils.workout.getDayPlan.invalidate();
      setEditingExerciseNotes(null);
    }
  });

  useEffect(() => {
    if (selectedDayProgress?.notes) {
      setDayNotes(selectedDayProgress.notes);
    } else {
      setDayNotes("");
    }
  }, [selectedDayProgress]);

  const updateExerciseMutation = trpc.progress.updateExerciseCompletion.useMutation({
    onSuccess: (data: any) => {
      utils.progress.getTodayProgress.invalidate();
      utils.progress.getDateProgress.invalidate();
      
      if (data?.unlocked && data.unlocked.length > 0) {
        data.unlocked.forEach((a: any) => triggerCelebration(a.type.replace(/_/g, ' ')));
      } else {
        if (data?.isPR) {
          playSound('pr');
          toast.success(getRandomMessage('personal_record'), {
            icon: <Trophy className="text-yellow-500" />
          });
        } else if (data?.isCompleted) {
          playSound('success');
          toast.success(getRandomMessage('workout_complete'));
        }
      }
    }
  });

  const addWeightMutation = trpc.metrics.add.useMutation({
    onSuccess: () => {
      toast.success("Weight recorded!");
      setIsWeightDialogOpen(false);
      utils.metrics.getHistory.invalidate();
    }
  });

  const addWaterMutation = trpc.water.add.useMutation({
    onSuccess: () => {
      utils.water.getDaily.invalidate();
    }
  });

  const markAllCompleteMutation = trpc.progress.markAllComplete.useMutation({
    onSuccess: (data: any) => {
      utils.progress.getTodayProgress.invalidate();
      utils.progress.getDateProgress.invalidate();
      
      if (data?.unlocked && data.unlocked.length > 0) {
        data.unlocked.forEach((a: any) => triggerCelebration(a.type.replace(/_/g, ' ')));
      } else {
        playSound('success');
        toast.success(getRandomMessage('workout_complete'));
      }
    }
  });

  const resetDayMutation = trpc.progress.resetDay.useMutation({
    onSuccess: () => {
      utils.progress.getTodayProgress.invalidate();
      utils.progress.getDateProgress.invalidate();
    }
  });

  const addExerciseMutation = trpc.workout.addExercise.useMutation({
    onSuccess: () => {
      utils.workout.getDayPlan.invalidate();
      toast.success("Exercise added!");
      setIsAddExerciseOpen(false);
      setNewExercise({ name: "", description: "", sets: 3, reps: "10-12", restSeconds: 60, notes: "" });
    }
  });

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    addExerciseMutation.mutate({ dayOfWeek: selectedDay, ...newExercise });
  };

  const handleDateSelect = (date: Date) => {
    const dayOfWeek = DAYS[date.getDay()];
    setSelectedDay(dayOfWeek);
  };

  useEffect(() => {
    const now = new Date();
    setSelectedDay(DAYS[now.getDay()]);
  }, []);

  const weightData = useMemo(() => {
    if (!weightHistory) return [];
    const data = weightHistory.map((m: any) => ({
      date: new Date(m.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weight: parseFloat(m.weight as any)
    })).reverse();
    
    if (weightView === 'WEEK') {
      return data.slice(-7);
    }
    return data.slice(-30);
  }, [weightHistory, weightView]);

  const weightTrend = useMemo(() => {
    if (!weightHistory || weightHistory.length < 2) return null;
    const current = parseFloat(weightHistory[0].weight as any);
    const previous = parseFloat(weightHistory[1].weight as any);
    const diff = current - previous;
    return {
      diff: Math.abs(diff).toFixed(1),
      isDown: diff < 0,
      isNeutral: diff === 0,
      rawDiff: diff
    };
  }, [weightHistory]);

  const waterPercentage = Math.min(100, ((waterIntake?.amountMl || 0) / (waterIntake?.targetMl || 3000)) * 100);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center text-white p-4 overflow-hidden relative">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 text-center"
        >
          <h1 className="text-6xl font-black mb-6 tracking-tighter bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            TRAIN <span className="text-purple-500">SMARTER</span>
          </h1>
          <p className="text-xl text-gray-400 mb-10 max-w-lg mx-auto leading-relaxed">
            The ultimate companion for your fitness journey. Track workouts, nutrition, and progress in one place.
          </p>
          
          <Card className="w-full max-sm p-8 bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl mx-auto">
            <form onSubmit={(e) => { e.preventDefault(); if (email) loginMutation.mutate({ email }); }} className="space-y-6">
              <div className="space-y-2 text-left">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Your Email</label>
                <Input 
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white h-14 text-lg focus:ring-purple-500 transition-all"
                  required
                />
              </div>
              <Button 
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white h-14 text-lg font-bold rounded-xl shadow-lg shadow-purple-600/20 transition-all transform hover:scale-[1.02]"
              >
                {loginMutation.isPending ? "Connecting..." : "Get Started Now"}
              </Button>
            </form>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white selection:bg-purple-500/30">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-600/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full" />
      </div>

      <header className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-600/20">
              <Activity className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter">ZENITH <span className="text-purple-500">FIT</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Link href="/achievements">
              <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
                AWARDS
              </Button>
            </Link>
            <Link href="/reports">
              <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
                REPORTS
              </Button>
            </Link>
            <Link href="/diet">
              <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
                DIET
              </Button>
            </Link>
            <Link href="/settings">
              <Button 
                variant="outline" 
                className="border-white/10 hover:bg-white/5 text-gray-400"
              >
                <SettingsIcon className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 relative">
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="text-4xl font-black mb-2">Dashboard</h2>
            <div className="flex items-center gap-2">
              <span className="text-gray-500 font-bold uppercase tracking-widest text-xs">GOAL:</span>
              <Select 
                value={settings?.fitnessGoal || "General Fitness"} 
                onValueChange={(val) => updateGoalMutation.mutate({ goal: val })}
              >
                <SelectTrigger className="w-[180px] bg-white/5 border-white/10 h-8 font-black text-[10px] text-purple-400 border-none p-0 hover:bg-transparent">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10 text-white">
                  {GOALS.map(g => <SelectItem key={g} value={g} className="font-bold">{g.toUpperCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </motion.div>
          <div className="flex flex-col items-end gap-2">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Active Session</p>
            <WorkoutSessionTimer />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <StatCard 
            title="WEIGHT TREND" 
            value={weightTrend ? `${weightTrend.rawDiff > 0 ? '+' : weightTrend.isDown ? '-' : ''}${weightTrend.diff}` : "--"} 
            unit="KG" 
            icon={<Scale className={`w-6 h-6 ${weightTrend?.isDown ? 'text-emerald-400' : weightTrend?.isNeutral ? 'text-blue-400' : 'text-orange-400'}`} />} 
            color={weightTrend?.isDown ? "from-emerald-500/20 to-teal-500/20" : weightTrend?.isNeutral ? "from-blue-500/20 to-indigo-500/20" : "from-orange-500/20 to-red-500/20"}
            borderColor={weightTrend?.isDown ? "border-emerald-500/20" : weightTrend?.isNeutral ? "border-blue-500/20" : "border-orange-500/20"}
          />
          <StatCard 
            title="CURRENT STREAK" 
            value={streak?.currentStreak || 0} 
            unit="DAYS" 
            icon={<Zap className="w-6 h-6 text-orange-400" />} 
            color="from-orange-500/20 to-red-500/20"
            borderColor="border-orange-500/20"
          />
          <StatCard 
            title="TOTAL COMPLETED" 
            value={globalStats?.totalCompleted || 0} 
            unit="WORKOUTS" 
            icon={<Award className="w-6 h-6 text-purple-400" />} 
            color="from-purple-500/20 to-pink-500/20"
            borderColor="border-purple-500/20"
          />
          <StatCard 
            title="THIS MONTH" 
            value={globalStats?.monthCompletion || 0} 
            unit="%" 
            icon={<TrendingUp className="w-6 h-6 text-emerald-400" />} 
            color="from-emerald-500/20 to-teal-500/20"
            borderColor="border-emerald-500/20"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-1 space-y-10">
            <RestTimer />
            <WorkoutCalendar onSelectDate={handleDateSelect} />

            <Card className="bg-white/5 border-white/10 p-6 rounded-3xl backdrop-blur-sm relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10" />
              <div className="flex justify-between items-center mb-6 relative z-10">
                <h3 className="font-black text-xl flex items-center gap-2">
                  <Droplets className="text-cyan-400" /> HYDRO
                </h3>
                <span className="text-gray-400 text-sm font-bold">{waterIntake?.amountMl || 0} / {waterIntake?.targetMl || 3000} ml</span>
              </div>
              <div className="relative h-4 bg-white/5 rounded-full mb-6 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${waterPercentage}%` }}
                  className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.5)]"
                />
              </div>
              <div className="grid grid-cols-4 gap-2 relative z-10">
                {[250, 500, 750, 1000].map(amount => (
                  <Button 
                    key={amount}
                    variant="outline"
                    onClick={() => addWaterMutation.mutate({ date: todayStr, amountMl: amount })}
                    className="bg-white/5 hover:bg-white/10 text-white font-bold border-white/5 h-10 text-xs px-0"
                  >
                    +{amount}
                  </Button>
                ))}
              </div>
            </Card>

            <Card className="bg-white/5 border-white/10 p-6 rounded-3xl backdrop-blur-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-black text-xl flex items-center gap-2">
                  <TrendingUp className="text-blue-400" /> WEIGHT
                </h3>
                <div className="flex gap-2">
                   <Button size="sm" variant="ghost" onClick={() => setWeightView(weightView === 'WEEK' ? 'MONTH' : 'WEEK')} className="text-gray-500 font-bold hover:bg-white/5 h-8 text-[10px]">
                    {weightView}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setIsWeightDialogOpen(true)} className="text-blue-400 font-bold hover:bg-blue-400/10 h-8">
                    LOG
                  </Button>
                </div>
              </div>
              <div className="h-48 w-full">
                {weightData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightData}>
                      <defs>
                        <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} />
                      <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                        itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                      />
                      <Area type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500 italic text-sm">No weight logs yet</div>
                )}
              </div>
            </Card>

            <Card className="bg-white/5 border-white/10 p-6 rounded-3xl backdrop-blur-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-black text-xl flex items-center gap-2">
                  <Ruler className="text-emerald-400" /> MEASURE
                </h3>
                <Button size="sm" variant="ghost" onClick={() => setIsMeasurementsDialogOpen(true)} className="text-emerald-400 font-bold hover:bg-emerald-400/10 h-8">
                  UPDATE
                </Button>
              </div>
              {measurementsHistory && measurementsHistory.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  <MeasurementItem label="CHEST" value={measurementsHistory[0].chest} unit="cm" />
                  <MeasurementItem label="WAIST" value={measurementsHistory[0].waist} unit="cm" />
                  <MeasurementItem label="ARMS" value={measurementsHistory[0].arms} unit="cm" />
                  <MeasurementItem label="THIGHS" value={measurementsHistory[0].thighs} unit="cm" />
                </div>
              ) : (
                <div className="py-4 text-center text-gray-500 italic text-sm">No measurements recorded</div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-10">
            <Card className="bg-white/5 border-white/10 p-4 rounded-3xl backdrop-blur-sm">
              <div className="flex overflow-x-auto pb-2 gap-3 scrollbar-hide">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`flex-shrink-0 px-6 py-4 rounded-2xl font-black transition-all ${
                      selectedDay === day
                        ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30 scale-105"
                        : "bg-white/5 text-gray-500 hover:bg-white/10"
                    }`}
                  >
                    {day.substring(0, 3).toUpperCase()}
                  </button>
                ))}
              </div>
            </Card>

            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="text-3xl font-black tracking-tight">{dayPlan?.focus || "Rest Day"}</h3>
                  <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">{selectedDay}</p>
                </div>
                <div className="flex gap-2">
                  <Dialog open={isAddExerciseOpen} onOpenChange={setIsAddExerciseOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/10 font-bold">
                        <Plus className="w-5 h-5 mr-2" /> ADD
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-900 border-white/10 text-white rounded-3xl">
                      <DialogHeader><DialogTitle className="text-2xl font-black">NEW EXERCISE</DialogTitle></DialogHeader>
                      <form onSubmit={handleAddExercise} className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label className="text-gray-400 font-bold uppercase text-xs">Name</Label>
                          <Input value={newExercise.name} onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })} className="bg-white/5 border-white/10" required />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-gray-400 font-bold uppercase text-xs">Sets</Label>
                            <Input type="number" value={newExercise.sets} onChange={(e) => setNewExercise({ ...newExercise, sets: parseInt(e.target.value) || 0 })} className="bg-white/5 border-white/10" />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-400 font-bold uppercase text-xs">Reps</Label>
                            <Input value={newExercise.reps} onChange={(e) => setNewExercise({ ...newExercise, reps: e.target.value })} className="bg-white/5 border-white/10" />
                          </div>
                        </div>
                        <Button type="submit" className="w-full bg-purple-600 font-black h-12 rounded-xl">SAVE EXERCISE</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                  <Button onClick={() => markAllCompleteMutation.mutate()} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/20">FINISH ALL</Button>
                </div>
              </div>

              <AnimatePresence mode="popLayout">
                <div className="space-y-4">
                  {dayPlan?.exercises?.map((ex: any, idx: number) => (
                    <ExerciseRow 
                      key={ex.id} 
                      exercise={ex} 
                      color={COLORS[idx % COLORS.length]}
                      completion={selectedDayProgress?.exercises?.find((e: any) => e.exerciseId === ex.id)}
                      onToggle={(completed: boolean, weight?: string) => updateExerciseMutation.mutate({ exerciseId: ex.id, date: selectedDate, isCompleted: completed, setsCompleted: completed ? ex.sets : 0, weight: weight ? parseFloat(weight) : undefined })}
                      onEditNotes={(data: any) => setEditingExerciseNotes(data)}
                    />
                  ))}
                  {(!dayPlan?.exercises || dayPlan.exercises.length === 0) && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-20 text-center bg-white/5 rounded-3xl border-2 border-dashed border-white/5">
                      <p className="text-gray-500 font-black text-xl italic uppercase tracking-tighter">Time to rest and recover</p>
                    </motion.div>
                  )}
                </div>
              </AnimatePresence>

              {dayPlan && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
                  <WorkoutJournal notes={dayNotes} onSave={(notes: string) => updateDayNotesMutation.mutate({ date: selectedDate, notes })} isPending={updateDayNotesMutation.isPending} />
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={isMeasurementsDialogOpen} onOpenChange={setIsMeasurementsDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white rounded-3xl">
          <DialogHeader><DialogTitle className="text-2xl font-black">BODY MEASUREMENTS (CM)</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            {Object.keys(measurements).map(key => (
              <div key={key} className="space-y-2">
                <Label className="text-gray-400 font-bold uppercase text-xs">{key}</Label>
                <Input type="number" step="0.1" value={(measurements as any)[key]} onChange={(e) => setMeasurements({...measurements, [key]: e.target.value})} className="bg-white/5 border-white/10" />
              </div>
            ))}
          </div>
          <Button onClick={() => addMeasurementMutation.mutate({ 
            date: todayStr, 
            chest: parseFloat(measurements.chest) || 0,
            waist: parseFloat(measurements.waist) || 0,
            arms: parseFloat(measurements.arms) || 0,
            shoulders: parseFloat(measurements.shoulders) || 0,
            thighs: parseFloat(measurements.thighs) || 0
          })} className="w-full bg-emerald-600 font-black h-12 rounded-xl">SAVE MEASUREMENTS</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={isPhotoDialogOpen} onOpenChange={setIsPhotoDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white rounded-3xl">
          <DialogHeader><DialogTitle className="text-2xl font-black">ADD PROGRESS PHOTO</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Image URL</Label>
              <Input value={photoData.url} onChange={(e) => setPhotoData({...photoData, url: e.target.value})} className="bg-white/5 border-white/10" placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Category</Label>
              <Select value={photoData.category} onValueChange={(val) => setPhotoData({...photoData, category: val as any})}>
                <SelectTrigger className="bg-white/5 border-white/10 h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10 text-white">
                  <SelectItem value="Front">FRONT</SelectItem>
                  <SelectItem value="Side">SIDE</SelectItem>
                  <SelectItem value="Back">BACK</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => addPhotoMutation.mutate({ ...photoData, date: todayStr })} className="w-full bg-pink-600 font-black h-12 rounded-xl">LOG PHOTO</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isWeightDialogOpen} onOpenChange={setIsWeightDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white rounded-3xl">
          <DialogHeader><DialogTitle className="text-2xl font-black">LOG WEIGHT</DialogTitle></DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Current Weight (KG)</Label>
              <Input type="number" step="0.1" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} className="bg-white/5 border-white/10 h-14 text-2xl font-black text-center" />
            </div>
            <Button onClick={() => { if (newWeight) addWeightMutation.mutate({ date: todayStr, weight: parseFloat(newWeight) }); }} className="w-full bg-blue-600 font-black h-12 rounded-xl">RECORD</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingExerciseNotes} onOpenChange={(open) => !open && setEditingExerciseNotes(null)}>
        <DialogContent className="bg-slate-900 border-white/10 text-white rounded-3xl">
          <DialogHeader><DialogTitle className="text-2xl font-black">{editingExerciseNotes?.name} NOTES</DialogTitle></DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Weight (KG)</Label>
              <Input type="number" step="0.5" value={editingExerciseNotes?.weight || ""} onChange={(e) => setEditingExerciseNotes({ ...editingExerciseNotes!, weight: e.target.value })} className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Notes</Label>
              <Textarea value={editingExerciseNotes?.notes || ""} onChange={(e) => setEditingExerciseNotes({ ...editingExerciseNotes!, notes: e.target.value })} placeholder="e.g. increase weight next session, improve form..." className="bg-white/5 border-white/10 min-h-[120px]" />
            </div>
            <Button onClick={() => {
              updateExerciseNotesMutation.mutate({ exerciseId: editingExerciseNotes!.id, notes: editingExerciseNotes!.notes });
              if (editingExerciseNotes?.weight) {
                updateExerciseMutation.mutate({ exerciseId: editingExerciseNotes!.id, date: selectedDate, isCompleted: true, setsCompleted: 0, weight: parseFloat(editingExerciseNotes.weight) });
              }
            }} className="w-full bg-purple-600 font-black h-12 rounded-xl">SAVE NOTES & WEIGHT</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, unit, icon, color, borderColor }: any) {
  return (
    <motion.div whileHover={{ y: -5 }} className={`bg-white/5 border ${borderColor} p-6 rounded-3xl backdrop-blur-sm relative overflow-hidden group transition-all`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 group-hover:opacity-100 transition-opacity`} />
      <div className="relative z-10 flex justify-between items-start">
        <div>
          <p className="text-gray-500 text-xs font-black tracking-widest uppercase mb-1">{title}</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black">{value}</span>
            <span className="text-gray-500 text-xs font-bold uppercase">{unit}</span>
          </div>
        </div>
        <div className="p-2 bg-white/5 rounded-xl border border-white/5">{icon}</div>
      </div>
    </motion.div>
  );
}

function ExerciseRow({ exercise, color, completion, onToggle, onEditNotes }: any) {
  const isCompleted = completion?.isCompleted || false;
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`bg-white/5 border border-white/10 p-6 rounded-3xl group transition-all ${isCompleted ? 'opacity-60' : ''}`} style={{ borderLeft: `6px solid ${color}` }}>
      <div className="flex items-center gap-6">
        <button onClick={() => onToggle(!isCompleted, completion?.weight)} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isCompleted ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}>
          {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
        </button>
        <div className="flex-1">
          <h4 className={`text-xl font-black ${isCompleted ? 'line-through text-gray-500' : 'text-white'}`}>{exercise.name}</h4>
          <p className="text-gray-500 font-medium text-sm">{exercise.description}</p>
        </div>
        <div className="flex gap-4">
          <StatBox label="SETS" value={exercise.sets} />
          <StatBox label="REPS" value={exercise.reps} />
          <StatBox label="LAST" value={completion?.weight ? `${completion.weight}kg` : "--"} />
          <Button variant="ghost" size="icon" onClick={() => onEditNotes({ id: exercise.id, name: exercise.name, notes: exercise.notes || "", weight: completion?.weight || "" })} className="text-gray-500 hover:text-purple-400 hover:bg-purple-500/10 rounded-xl"><Pencil className="w-4 h-4" /></Button>
        </div>
      </div>
    </motion.div>
  );
}

function WorkoutJournal({ notes, onSave, isPending }: any) {
  const [localNotes, setLocalNotes] = useState(notes);
  useEffect(() => { setLocalNotes(notes); }, [notes]);
  return (
    <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-6">
        <BookOpen className="text-purple-500 w-6 h-6" />
        <h3 className="font-black text-2xl tracking-tight">WORKOUT JOURNAL</h3>
      </div>
      <Textarea value={localNotes} onChange={(e) => setLocalNotes(e.target.value)} placeholder="How was the workout? Focus, energy levels, and observations..." className="bg-white/5 border-white/10 min-h-[150px] mb-6 rounded-2xl p-4 focus:ring-purple-500" />
      <Button onClick={() => onSave(localNotes)} disabled={isPending || localNotes === notes} className="w-full bg-purple-600 hover:bg-purple-700 font-black h-12 rounded-xl">{isPending ? "SAVING..." : "SAVE JOURNAL ENTRY"}</Button>
    </Card>
  );
}

function MeasurementItem({ label, value, unit }: any) {
  return (
    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
      <p className="text-[10px] font-black text-gray-500 uppercase">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-black">{value || "--"}</span>
        <span className="text-[10px] text-gray-500 font-bold uppercase">{unit}</span>
      </div>
    </div>
  );
}

function StatBox({ label, value }: any) {
  return (
    <div className="bg-white/5 px-4 py-2 rounded-xl text-center border border-white/5 min-w-[70px]">
      <p className="text-[10px] font-black text-gray-500 uppercase">{label}</p>
      <p className="text-sm font-black text-white">{value}</p>
    </div>
  );
}
