import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { 
  Award, Trophy, Star, Zap, Target, Calendar, 
  ChevronLeft, Flame, CheckCircle2, Crown, Medal
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

const ACHIEVEMENT_TYPES = [
  { id: 'first_workout', name: 'First Workout', description: 'Your journey begins here!', icon: <Zap className="w-8 h-8" />, color: 'bg-blue-500' },
  { id: 'streak_7', name: '7 Day Streak', description: 'A full week of consistency!', icon: <Flame className="w-8 h-8" />, color: 'bg-orange-500' },
  { id: 'streak_30', name: '30 Day Streak', description: 'One month of dedication!', icon: <Flame className="w-8 h-8" />, color: 'bg-red-500' },
  { id: 'streak_100', name: '100 Day Streak', description: 'Legendary consistency!', icon: <Crown className="w-8 h-8" />, color: 'bg-yellow-500' },
  { id: 'workouts_50', name: '50 Workouts', description: 'Halfway to a hundred!', icon: <Medal className="w-8 h-8" />, color: 'bg-purple-500' },
  { id: 'workouts_100', name: '100 Workouts', description: 'Century of sweat!', icon: <Trophy className="w-8 h-8" />, color: 'bg-indigo-500' },
  { id: 'perfect_week', name: 'Perfect Week', description: '100% completion for 7 days!', icon: <CheckCircle2 className="w-8 h-8" />, color: 'bg-emerald-500' },
  { id: 'perfect_month', name: 'Perfect Month', description: 'No days missed this month!', icon: <Star className="w-8 h-8" />, color: 'bg-pink-500' },
];

export default function Achievements() {
  const { user } = useAuth();
  const { data: userAchievements } = trpc.achievements.getAchievements.useQuery(undefined, { enabled: !!user });

  if (!user) return null;

  const unlockedIds = new Set(userAchievements?.map((a: any) => a.type));

  return (
    <div className="min-h-screen bg-[#0f172a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-600/20">
              <Award className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter">ZENITH <span className="text-purple-500">AWARDS</span></h1>
          </div>
          
          <Link href="/">
            <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
              <ChevronLeft className="w-4 h-4 mr-2" /> DASHBOARD
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-12">
          <h2 className="text-4xl font-black mb-2">Hall of Fame</h2>
          <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">
            {userAchievements?.length || 0} / {ACHIEVEMENT_TYPES.length} UNLOCKED
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ACHIEVEMENT_TYPES.map((type, idx) => {
            const isUnlocked = unlockedIds.has(type.id as any);
            const achievementData = userAchievements?.find((a: any) => a.type === type.id);

            return (
              <motion.div
                key={type.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className={`relative h-full border-2 transition-all duration-500 ${
                  isUnlocked 
                    ? 'bg-white/5 border-white/10 hover:border-purple-500/50' 
                    : 'bg-white/2 border-dashed border-white/5 opacity-40'
                } p-8 rounded-[2.5rem] flex flex-col items-center text-center overflow-hidden`}>
                  
                  {isUnlocked && (
                    <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10" />
                  )}

                  <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center mb-6 shadow-2xl ${
                    isUnlocked ? type.color : 'bg-gray-800'
                  }`}>
                    {type.icon}
                  </div>

                  <h3 className={`text-xl font-black mb-2 ${isUnlocked ? 'text-white' : 'text-gray-500'}`}>
                    {type.name.toUpperCase()}
                  </h3>
                  <p className="text-gray-500 text-sm font-medium mb-6 leading-relaxed">
                    {type.description}
                  </p>

                  {isUnlocked && achievementData && (
                    <div className="mt-auto">
                      <span className="bg-purple-500/20 text-purple-400 px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase">
                        {new Date(achievementData.unlockedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
