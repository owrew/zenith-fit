import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { 
  Settings as SettingsIcon, Bell, Volume2, Moon, Sun, 
  Target, User, ChevronLeft, Shield, Smartphone,
  Info, LogOut, Trash2
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Settings() {
  const { user, logout } = useAuth();
  const utils = trpc.useUtils();
  const { data: settings } = trpc.settings.getSettings.useQuery(undefined, { enabled: !!user });

  const updateSettingsMutation = trpc.settings.updateSettings.useMutation({
    onSuccess: () => {
      toast.success("Settings saved");
      utils.settings.getSettings.invalidate();
    }
  });

  if (!user || !settings) return null;

  return (
    <div className="min-h-screen bg-[#0f172a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center border border-white/10">
              <SettingsIcon className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter uppercase">Settings</h1>
          </div>
          
          <Link href="/">
            <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
              <ChevronLeft className="w-4 h-4 mr-2" /> DASHBOARD
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 gap-8">
          
          {/* Account Section */}
          <section className="space-y-6">
            <h2 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] px-4">Account Profile</h2>
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm">
              <div className="flex items-center gap-6 mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[2rem] flex items-center justify-center shadow-xl">
                  <User className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-black">{user.name || "Fitness Enthusiast"}</h3>
                  <p className="text-gray-500 font-bold">{user.email}</p>
                </div>
              </div>
              <div className="flex gap-4">
                <Button onClick={() => logout()} variant="outline" className="border-white/10 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 font-black rounded-xl">
                  <LogOut className="w-4 h-4 mr-2" /> SIGN OUT
                </Button>
                <Button variant="ghost" className="text-gray-500 hover:text-white font-bold rounded-xl">
                  EDIT PROFILE
                </Button>
              </div>
            </Card>
          </section>

          {/* Preferences Section */}
          <section className="space-y-6">
            <h2 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] px-4">Preferences</h2>
            <Card className="bg-white/5 border-white/10 rounded-[2rem] divide-y divide-white/5 overflow-hidden">
              <SettingsToggle 
                icon={<Bell className="w-5 h-5 text-blue-400" />}
                title="Notifications"
                description="Receive reminders and achievement alerts"
                checked={settings.notificationsEnabled}
                onCheckedChange={(val: boolean) => updateSettingsMutation.mutate({ notificationsEnabled: val })}
              />
              <SettingsToggle 
                icon={<Volume2 className="w-5 h-5 text-emerald-400" />}
                title="Sound Effects"
                description="Play sounds on completion and awards"
                checked={settings.soundEnabled}
                onCheckedChange={(val: boolean) => updateSettingsMutation.mutate({ soundEnabled: val })}
              />
              <div className="p-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-orange-500/20 rounded-2xl border border-orange-500/20">
                    <Sun className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <h4 className="font-black text-lg uppercase">Theme</h4>
                    <p className="text-gray-500 text-sm font-medium">Select your preferred interface style</p>
                  </div>
                </div>
                <Select value={settings.theme} onValueChange={(val: "light" | "dark") => updateSettingsMutation.mutate({ theme: val })}>
                  <SelectTrigger className="w-[120px] bg-white/5 border-white/10 h-10 font-black text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    <SelectItem value="dark" className="font-bold">DARK</SelectItem>
                    <SelectItem value="light" className="font-bold">LIGHT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </section>

          {/* Goal Section */}
          <section className="space-y-6">
            <h2 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] px-4">Fitness Goals</h2>
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem]">
               <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-purple-500/20 rounded-2xl border border-purple-500/20">
                    <Target className="w-5 h-5 text-purple-500" />
                  </div>
                  <div>
                    <h4 className="font-black text-lg uppercase">Current Focus</h4>
                    <p className="text-gray-500 text-sm font-medium">We'll adapt your targets based on this goal</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {["Muscle Gain", "Fat Loss", "Visible Abs", "Strength", "General Fitness"].map(goal => (
                    <button 
                      key={goal}
                      onClick={() => updateSettingsMutation.mutate({ theme: settings.theme as any })} // Mock update for goal in this view if needed
                      className={`p-4 rounded-2xl border font-black text-sm transition-all ${
                        settings.fitnessGoal === goal 
                        ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20' 
                        : 'bg-white/2 border-white/5 text-gray-500 hover:bg-white/5'
                      }`}
                    >
                      {goal.toUpperCase()}
                    </button>
                  ))}
                </div>
            </Card>
          </section>

          {/* Danger Zone */}
          <section className="space-y-6 mt-10">
             <h2 className="text-xs font-black text-red-500 uppercase tracking-[0.2em] px-4">Danger Zone</h2>
             <Card className="bg-red-500/5 border-red-500/10 p-8 rounded-[2rem]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-lg text-red-500 uppercase">Delete Account</h4>
                    <p className="text-gray-500 text-sm font-medium">Permanently remove all your workout and diet data</p>
                  </div>
                  <Button variant="ghost" className="text-red-500 hover:bg-red-500/10 font-black rounded-xl">
                    <Trash2 className="w-5 h-5 mr-2" /> DELETE
                  </Button>
                </div>
             </Card>
          </section>

        </div>
      </main>

      <footer className="max-w-4xl mx-auto px-6 py-20 text-center opacity-30">
        <p className="text-[10px] font-black uppercase tracking-widest">ZENITH FIT v1.0.0</p>
        <p className="text-[10px] font-bold mt-2">PRODUCTION READY PROTOTYPE</p>
      </footer>
    </div>
  );
}

function SettingsToggle({ icon, title, description, checked, onCheckedChange }: any) {
  return (
    <div className="p-8 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white/5 rounded-2xl border border-white/5">
          {icon}
        </div>
        <div>
          <h4 className="font-black text-lg uppercase">{title}</h4>
          <p className="text-gray-500 text-sm font-medium">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
