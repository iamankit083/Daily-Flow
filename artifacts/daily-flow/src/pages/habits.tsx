import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Settings2, Trash2, Edit } from "lucide-react";
import { 
  useGetHabits, 
  useCreateHabit, 
  useUpdateHabit, 
  useDeleteHabit,
  getGetHabitsQueryKey
} from "@workspace/api-client-react";
import type { Habit } from "@workspace/api-client-react/src/generated/api.schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const ICONS = ['💪', '🧘', '🏃', '📚', '💧', '🍎', '😴', '🎯', '✍️', '🧹', '🎨', '🎸'];
const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#a855f7', '#f43f5e', '#f97316', '#eab308'];

export default function Habits() {
  const { data: habits, isLoading } = useGetHabits();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [frequency, setFrequency] = useState<"daily"|"weekly">("daily");
  const [icon, setIcon] = useState(ICONS[0]);
  const [color, setColor] = useState(COLORS[0]);

  const resetForm = () => {
    setName("");
    setDesc("");
    setFrequency("daily");
    setIcon(ICONS[0]);
    setColor(COLORS[0]);
    setEditingHabit(null);
  };

  const openEdit = (h: Habit) => {
    setEditingHabit(h);
    setName(h.name);
    setDesc(h.description || "");
    setFrequency(h.frequency as "daily"|"weekly");
    setIcon(h.icon);
    setColor(h.color);
    setIsDialogOpen(true);
  };

  const createMutation = useCreateHabit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
        setIsDialogOpen(false);
        resetForm();
        toast({ title: "Habit created successfully" });
      }
    }
  });

  const updateMutation = useUpdateHabit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
        setIsDialogOpen(false);
        resetForm();
        toast({ title: "Habit updated successfully" });
      }
    }
  });

  const deleteMutation = useDeleteHabit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHabitsQueryKey() });
        toast({ title: "Habit deleted" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingHabit) {
      updateMutation.mutate({
        id: editingHabit.id,
        data: { name, description: desc, frequency, icon, color }
      });
    } else {
      createMutation.mutate({
        data: { name, description: desc, frequency, icon, color, targetDays: frequency === "weekly" ? [3] : undefined }
      });
    }
  };

  const toggleActive = (habit: Habit, checked: boolean) => {
    updateMutation.mutate({
      id: habit.id,
      data: { isActive: checked }
    });
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Manage Habits</h1>
          <p className="text-muted-foreground mt-1">Add, edit, or customize your routines.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          if(!open) resetForm();
          setIsDialogOpen(open);
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-xl px-6 font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5">
              <Plus className="w-5 h-5 mr-2" /> Add New Habit
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">{editingHabit ? "Edit Habit" : "Create New Habit"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 mt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Habit Name</label>
                <Input 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="e.g. Read 10 pages" 
                  className="rounded-xl bg-muted/30"
                  required 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description (optional)</label>
                <Input 
                  value={desc} 
                  onChange={(e) => setDesc(e.target.value)} 
                  placeholder="Why do you want to do this?" 
                  className="rounded-xl bg-muted/30"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Frequency</label>
                <div className="grid grid-cols-2 gap-2 bg-muted/50 p-1 rounded-xl">
                  <button 
                    type="button"
                    onClick={() => setFrequency("daily")}
                    className={cn(
                      "py-2 rounded-lg text-sm font-medium transition-all",
                      frequency === "daily" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Daily
                  </button>
                  <button 
                    type="button"
                    onClick={() => setFrequency("weekly")}
                    className={cn(
                      "py-2 rounded-lg text-sm font-medium transition-all",
                      frequency === "weekly" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Weekly
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Pick an Icon</label>
                <div className="flex flex-wrap gap-2">
                  {ICONS.map(i => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIcon(i)}
                      className={cn(
                        "w-12 h-12 text-2xl flex items-center justify-center rounded-xl transition-all",
                        icon === i ? "bg-primary/20 border-2 border-primary shadow-sm" : "bg-muted/50 hover:bg-muted border-2 border-transparent"
                      )}
                    >
                      {i}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Accent Color</label>
                <div className="flex flex-wrap gap-3">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        "w-10 h-10 rounded-full transition-all border-4 shadow-sm",
                        color === c ? "border-background ring-2 ring-primary scale-110" : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full rounded-xl py-6 mt-4 font-semibold" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingHabit ? "Save Changes" : "Create Habit"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          [1,2,3].map(i => <div key={i} className="h-40 bg-muted/30 rounded-2xl animate-pulse" />)
        ) : habits?.map(habit => (
          <Card key={habit.id} className={cn("overflow-hidden border-border/50 rounded-2xl transition-all", !habit.isActive && "opacity-60 grayscale-[0.5]")}>
            <div className="h-2 w-full" style={{ backgroundColor: habit.color }} />
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div 
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm"
                  style={{ backgroundColor: `${habit.color}15` }}
                >
                  {habit.icon}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 mr-2">
                    <span className="text-xs font-medium text-muted-foreground">{habit.isActive ? 'Active' : 'Paused'}</span>
                    <Switch 
                      checked={habit.isActive} 
                      onCheckedChange={(checked) => toggleActive(habit, checked)} 
                    />
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(habit)} className="text-muted-foreground hover:text-primary">
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => {
                      if(confirm("Are you sure you want to delete this habit and all its history?")) {
                        deleteMutation.mutate({ id: habit.id });
                      }
                    }} 
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <h3 className="text-xl font-bold text-foreground mb-1">{habit.name}</h3>
              <p className="text-sm text-muted-foreground mb-4 min-h-[40px] line-clamp-2">
                {habit.description || "No description provided."}
              </p>
              <div className="flex gap-2">
                <span className="text-xs font-medium bg-secondary text-secondary-foreground px-2 py-1 rounded-md uppercase tracking-wider">
                  {habit.frequency}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
